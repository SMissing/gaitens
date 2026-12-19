import { getCurrentUser } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import type { CashUp, CashUpLine, CashUpSettings, CashUpTakings, Till, User } from '@/types/database'
import { saveCashUp, type CashUpStore, type NewCashUpLine, type NewCashUpRow } from '@/lib/v2/cash-up-save'
import {
  DEFAULT_LIMITS,
  countedPence,
  reportTotals,
  tillCashPence,
  venueDayProgress,
  venueDays,
  type Counts,
  type ReportTotals,
  type Venue,
  type VenueDay,
  type VenueDayStatus,
} from '@/lib/v2/cash-up'

/** Cash ups (scripts/83): reads and writes. Server only; tables are service-role only. */

export const isManagerRole = (role: string) => role === 'manager' || role === 'admin'

/** The signed-in user for an API route, or null (routes answer 401 themselves rather than redirect). */
export async function authorisedApiUser(): Promise<User | null> {
  return getCurrentUser()
}

export async function getTills(opts: { venue?: Venue; includeRetired?: boolean } = {}): Promise<Till[]> {
  let q = createAdminClient().from('tills').select('*')
  if (opts.venue) q = q.eq('venue', opts.venue)
  if (!opts.includeRetired) q = q.eq('active', true)
  const { data, error } = await q.order('venue').order('sortOrder').order('name')
  if (error) throw error
  return (data ?? []) as Till[]
}

/** The newest live cash up's float for each till */
export async function lastFloats(tillIds: string[]): Promise<Record<string, number>> {
  if (tillIds.length === 0) return {}
  const { data, error } = await createAdminClient()
    .from('cash_ups')
    .select('tillId, floatPence, tradingDate')
    .in('tillId', tillIds)
    .is('replacedAt', null)
    .order('tradingDate', { ascending: false })
    .limit(500)
  if (error) throw error
  const out: Record<string, number> = {}
  for (const r of data ?? []) if (!(r.tillId in out)) out[r.tillId] = r.floatPence
  return out
}

export async function getCashUpSettings(): Promise<CashUpSettings> {
  const { data } = await createAdminClient().from('cash_up_settings').select('okPence, offPence').eq('id', 1).maybeSingle()
  return data ?? DEFAULT_LIMITS
}

export interface ExistingCashUp {
  id: string
  createdBy: string
  createdByName: string
  createdAt: string
}

/** The live cash up for a till and trading date, if there is one */
export async function findLiveCashUp(tillId: string, tradingDate: string): Promise<ExistingCashUp | null> {
  const { data, error } = await createAdminClient()
    .from('cash_ups')
    .select('id, createdAt, createdBy, creator:users!cash_ups_createdBy_fkey(name)')
    .eq('tillId', tillId)
    .eq('tradingDate', tradingDate)
    .is('replacedAt', null)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const creator = data.creator as unknown as { name: string } | null
  return { id: data.id, createdAt: data.createdAt, createdBy: data.createdBy, createdByName: creator?.name ?? 'Someone' }
}

export type TakingsWithName = CashUpTakings & { createdByName: string }

const TAKINGS_SELECT = '*, creator:users!cash_up_takings_createdBy_fkey(name)'

function shapeTakings(row: Record<string, unknown>): TakingsWithName {
  const { creator, ...rest } = row as Record<string, unknown> & { creator: { name: string } | null }
  return { ...(rest as unknown as CashUpTakings), createdByName: creator?.name ?? 'Someone' }
}

/** The live Cash and Card taken for a venue and trading date, if put in yet */
export async function findLiveTakings(venue: Venue, tradingDate: string): Promise<TakingsWithName | null> {
  const { data, error } = await createAdminClient()
    .from('cash_up_takings')
    .select(TAKINGS_SELECT)
    .eq('venue', venue)
    .eq('tradingDate', tradingDate)
    .is('replacedAt', null)
    .maybeSingle()
  if (error) throw error
  return data ? shapeTakings(data) : null
}

async function listTakings(opts: { venue: Venue | 'all'; from: string; to: string }): Promise<TakingsWithName[]> {
  let q = createAdminClient()
    .from('cash_up_takings')
    .select(TAKINGS_SELECT)
    .is('replacedAt', null)
    .gte('tradingDate', opts.from)
    .lte('tradingDate', opts.to)
  if (opts.venue !== 'all') q = q.eq('venue', opts.venue)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []).map(shapeTakings)
}

/** Where a venue's day has got to: how many of its tills are in, and its result once they all are */
export async function venueDayStatus(venue: Venue, tradingDate: string): Promise<VenueDayStatus> {
  const [cashUps, takings, tills] = await Promise.all([
    listCashUps({ venue, from: tradingDate, to: tradingDate }),
    findLiveTakings(venue, tradingDate),
    getTills({ venue }),
  ])
  const [day] = venueDays(cashUps, takings ? [takings] : [])
  return venueDayProgress(day ?? { tills: [], differencePence: null }, tills.map(t => t.id))
}

/**
 * Put in a venue's takings for a day. 'first': only if none are in yet (a clash means someone
 * beat us to it, which is fine). 'correct' (managers): the live figure is kept on record,
 * replaced by the new one, like a corrected cash up.
 */
export async function saveTakings(
  user: User,
  input: { venue: Venue; tradingDate: string; cashPence: number; cardPence: number },
  mode: 'first' | 'correct'
): Promise<'ok' | 'conflict'> {
  const db = createAdminClient()
  const live = await findLiveTakings(input.venue, input.tradingDate)
  if (mode === 'first' && live) return 'ok'
  const row = {
    venue: input.venue,
    tradingDate: input.tradingDate,
    cashPence: input.cashPence,
    cardPence: input.cardPence,
    createdBy: live?.createdBy ?? user.id,
    ...(live ? { createdAt: live.createdAt, updatedBy: user.id, updatedAt: new Date().toISOString() } : {}),
  }
  if (!live) {
    const { error } = await db.from('cash_up_takings').insert(row)
    if (error?.code === UNIQUE_VIOLATION) return mode === 'first' ? 'ok' : 'conflict'
    if (error) throw error
    return 'ok'
  }
  // Same order as saveCashUp: new one in as not-live, retire the old, then the new goes live
  const { data: added, error: addError } = await db
    .from('cash_up_takings')
    .insert({ ...row, replacedAt: new Date().toISOString() })
    .select('id')
    .single()
  if (addError) throw addError
  const dropNew = () => db.from('cash_up_takings').delete().eq('id', added.id)
  const { data: retired, error: retireError } = await db
    .from('cash_up_takings')
    .update({ replacedAt: new Date().toISOString(), replacedBy: added.id })
    .eq('id', live.id)
    .is('replacedAt', null)
    .select('id')
  if (retireError || (retired ?? []).length !== 1) {
    await dropNew()
    if (retireError) throw retireError
    return 'conflict'
  }
  const { error: liveError } = await db.from('cash_up_takings').update({ replacedAt: null }).eq('id', added.id)
  if (liveError) {
    await db.from('cash_up_takings').update({ replacedAt: null, replacedBy: null }).eq('id', live.id)
    await dropNew()
    if (liveError.code === UNIQUE_VIOLATION) return 'conflict'
    throw liveError
  }
  return 'ok'
}

export type CashUpWithLines = CashUp & { tillName: string; createdByName: string; lines: CashUpLine[] }

const CASH_UP_SELECT = '*, till:tills(name), creator:users!cash_ups_createdBy_fkey(name), lines:cash_up_lines(*)'

function shape(row: Record<string, unknown>): CashUpWithLines {
  const { till, creator, lines, ...rest } = row as Record<string, unknown> & {
    till: { name: string } | null
    creator: { name: string } | null
    lines: CashUpLine[] | null
  }
  return {
    ...(rest as unknown as CashUp),
    tillName: till?.name ?? 'Till',
    createdByName: creator?.name ?? 'Someone',
    lines: [...(lines ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
  }
}

/** Live cash ups for a venue (or all) between two trading dates, inclusive */
export async function listCashUps(opts: { venue: Venue | 'all'; from: string; to: string }): Promise<CashUpWithLines[]> {
  let q = createAdminClient()
    .from('cash_ups')
    .select(CASH_UP_SELECT)
    .is('replacedAt', null)
    .gte('tradingDate', opts.from)
    .lte('tradingDate', opts.to)
  if (opts.venue !== 'all') q = q.eq('venue', opts.venue)
  const { data, error } = await q.order('tradingDate').order('venue')
  if (error) throw error
  return (data ?? []).map(shape).sort((a, b) => a.tradingDate.localeCompare(b.tradingDate) || a.venue.localeCompare(b.venue) || a.tillName.localeCompare(b.tillName))
}

export async function getCashUp(id: string): Promise<CashUpWithLines | null> {
  const { data, error } = await createAdminClient().from('cash_ups').select(CASH_UP_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? shape(data) : null
}

export interface SubmitInput {
  venue: Venue
  tillId: string
  tradingDate: string
  floatPence: number
  counts: Counts
  receipts: { amountPence: number; note?: string | null }[]
  payouts: { amountPence: number; note: string }[]
  /** The venue's Cash and Card taken, sent by whoever is first at this venue on this day */
  takings?: { cashPence: number; cardPence: number }
}

/** Every total is worked out here from the raw figures; nothing the phone sends as a total is trusted. */
function totalsOf(input: SubmitInput) {
  const receiptsPence = input.receipts.reduce((s, r) => s + r.amountPence, 0)
  const payoutsPence = input.payouts.reduce((s, r) => s + r.amountPence, 0)
  const counts = Object.fromEntries(Object.entries(input.counts).filter(([, n]) => (n ?? 0) > 0))
  return {
    denominations: counts,
    countedPence: countedPence(counts),
    receiptsPence,
    payoutsPence,
    // The cash this till took; Cash and Card taken are per venue and day (cash_up_takings)
    differencePence: tillCashPence({
      floatPence: input.floatPence,
      counts,
      receipts: input.receipts.map(r => r.amountPence),
      payouts: input.payouts.map(r => r.amountPence),
    }),
    tillCashPence: 0,
    tillCardPence: 0,
  }
}

function linesOf(input: SubmitInput): NewCashUpLine[] {
  return [
    ...input.receipts.map((r, i) => ({ kind: 'receipt' as const, amountPence: r.amountPence, note: r.note?.trim() || null, sortOrder: i })),
    ...input.payouts.map((r, i) => ({ kind: 'payout' as const, amountPence: r.amountPence, note: r.note.trim(), sortOrder: i })),
  ]
}

const UNIQUE_VIOLATION = '23505'

/** cash_ups and cash_up_lines behind the steps saveCashUp runs (lib/v2/cash-up-save.ts); every error is checked. */
function supabaseStore(): CashUpStore {
  const db = createAdminClient()
  return {
    async insertPending(row) {
      const { data, error } = await db.from('cash_ups').insert({ ...row, replacedAt: new Date().toISOString() }).select('id').single()
      if (error) throw error
      return data.id as string
    },
    async insertLines(cashUpId, lines) {
      const { error } = await db.from('cash_up_lines').insert(lines.map(l => ({ ...l, cashUpId })))
      if (error) throw error
    },
    async deleteRow(id) {
      const { error } = await db.from('cash_ups').delete().eq('id', id)
      if (error) throw error
    },
    async retire(oldId, newId) {
      const { data, error } = await db
        .from('cash_ups')
        .update({ replacedAt: new Date().toISOString(), replacedBy: newId })
        .eq('id', oldId)
        .is('replacedAt', null)
        .select('id')
      if (error) throw error
      return (data ?? []).length === 1
    },
    async unretire(oldId) {
      const { error } = await db.from('cash_ups').update({ replacedAt: null, replacedBy: null }).eq('id', oldId)
      if (error) throw error
    },
    async goLive(id) {
      const { error } = await db.from('cash_ups').update({ replacedAt: null }).eq('id', id)
      if (error?.code === UNIQUE_VIOLATION) return 'conflict'
      if (error) throw error
      return 'ok'
    },
  }
}

export type WriteResult = { id: string } | { conflict: string } | { stale: true } | { error: string } | { needTakings: true }

async function conflictWith(tillId: string, tradingDate: string): Promise<{ conflict: string }> {
  const live = await findLiveCashUp(tillId, tradingDate)
  return { conflict: live?.id ?? '' }
}

/**
 * Save a cash up. With replaceId (managers only, checked by the route) the live one for the same
 * till and day is kept on record, marked as replaced by the new one.
 */
export async function createCashUp(user: User, input: SubmitInput, replaceId?: string): Promise<WriteResult> {
  const db = createAdminClient()
  const { data: till, error: tillError } = await db.from('tills').select('id, venue, active').eq('id', input.tillId).maybeSingle()
  if (tillError) throw tillError
  if (!till || till.venue !== input.venue || !till.active) return { error: 'That till isn’t at this venue' }

  if (replaceId) {
    const { data: old, error } = await db.from('cash_ups').select('tillId, tradingDate').eq('id', replaceId).maybeSingle()
    if (error) throw error
    if (!old || old.tillId !== input.tillId || old.tradingDate !== input.tradingDate) return { stale: true }
  }

  // The venue's takings go in first: they stand whether or not this till's save works
  if (input.takings) await saveTakings(user, { venue: input.venue, tradingDate: input.tradingDate, ...input.takings }, 'first')
  else if (!(await findLiveTakings(input.venue, input.tradingDate))) return { needTakings: true }

  const row: NewCashUpRow = {
    venue: input.venue,
    tillId: input.tillId,
    tradingDate: input.tradingDate,
    floatPence: input.floatPence,
    createdBy: user.id,
    ...totalsOf(input),
  }
  const result = await saveCashUp(supabaseStore(), row, linesOf(input), replaceId)
  if ('conflict' in result) return conflictWith(input.tillId, input.tradingDate)
  return result
}

/**
 * A manager correcting a cash up. The original stays on record (replaced by the corrected one);
 * the corrected one keeps who did the cash up and records who corrected it. Totals are worked out again.
 */
export async function updateCashUp(
  user: User,
  id: string,
  input: Omit<SubmitInput, 'venue' | 'tillId' | 'tradingDate' | 'takings'>
): Promise<WriteResult | null> {
  const existing = await getCashUp(id)
  if (!existing) return null
  if (existing.replacedAt) return { stale: true }
  const full: SubmitInput = { ...input, venue: existing.venue as Venue, tillId: existing.tillId, tradingDate: existing.tradingDate }
  const row: NewCashUpRow = {
    venue: existing.venue,
    tillId: existing.tillId,
    tradingDate: existing.tradingDate,
    floatPence: input.floatPence,
    createdBy: existing.createdBy,
    createdAt: existing.createdAt,
    updatedBy: user.id,
    updatedAt: new Date().toISOString(),
    ...totalsOf(full),
  }
  const result = await saveCashUp(supabaseStore(), row, linesOf(full), id)
  if ('conflict' in result) return conflictWith(existing.tillId, existing.tradingDate)
  return result
}

export interface StockLine {
  item: string
  quantity: number
  unitPricePence: number
  note: string | null
}

export interface CashUpReport {
  venue: Venue | 'all'
  from: string
  to: string
  cashUps: CashUpWithLines[]
  /** The cash ups grouped by day and venue, each against that venue's Cash taken */
  days: VenueDay<CashUpWithLines, TakingsWithName>[]
  /** Active tills per venue, to show how many of a day's tills are in */
  activeTills: Record<Venue, string[]>
  stock: { id: string | null; lines: StockLine[]; updatedAt: string | null }
  totals: ReportTotals
  limits: CashUpSettings
}

/** Live cash ups and the saved stock lines for a venue and period, with the totals and verdict */
export async function getCashUpReport(opts: { venue: Venue | 'all'; from: string; to: string }): Promise<CashUpReport> {
  const db = createAdminClient()
  const [cashUps, takings, tills, limits, { data: check, error }] = await Promise.all([
    listCashUps(opts),
    listTakings(opts),
    getTills(),
    getCashUpSettings(),
    db
      .from('stock_checks')
      .select('id, updatedAt, lines:stock_check_lines(item, quantity, unitPricePence, note, sortOrder)')
      .eq('venue', opts.venue)
      .eq('fromDate', opts.from)
      .eq('toDate', opts.to)
      .maybeSingle(),
  ])
  if (error) throw error
  const lines = ((check?.lines ?? []) as (StockLine & { sortOrder: number })[])
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(({ item, quantity, unitPricePence, note }) => ({ item, quantity: Number(quantity), unitPricePence, note }))
  const days = venueDays(cashUps, takings)
  const activeTills: Record<Venue, string[]> = { garrison: [], spirits: [], bassment: [] }
  for (const t of tills) activeTills[t.venue as Venue]?.push(t.id)
  return {
    ...opts,
    cashUps,
    days,
    activeTills,
    stock: { id: check?.id ?? null, lines, updatedAt: check?.updatedAt ?? null },
    totals: reportTotals(days, lines, limits),
    limits,
  }
}

/** Replace the stock lines saved for a venue and period */
export async function saveStockCheck(user: User, opts: { venue: Venue | 'all'; from: string; to: string; lines: StockLine[] }) {
  const db = createAdminClient()
  const { data: check, error } = await db
    .from('stock_checks')
    .upsert(
      { venue: opts.venue, fromDate: opts.from, toDate: opts.to, createdBy: user.id, updatedAt: new Date().toISOString() },
      { onConflict: 'venue,fromDate,toDate' }
    )
    .select('id')
    .single()
  if (error) throw error
  const { error: delError } = await db.from('stock_check_lines').delete().eq('stockCheckId', check.id)
  if (delError) throw delError
  if (opts.lines.length) {
    const { error: insError } = await db
      .from('stock_check_lines')
      .insert(opts.lines.map((l, i) => ({ ...l, note: l.note?.trim() || null, item: l.item.trim(), stockCheckId: check.id, sortOrder: i })))
    if (insError) throw insError
  }
}

export async function saveCashUpSettings(limits: CashUpSettings) {
  const { error } = await createAdminClient().from('cash_up_settings').upsert({ id: 1, ...limits })
  if (error) throw error
}
