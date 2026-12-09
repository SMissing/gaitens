/**
 * Cash up: the sums and rules, with no database or framework imports (tested by cash-up.test.ts).
 * All money is whole pence. The till balances when
 *   counted + receipts + other cash out − float = the till's Cash total.
 */

import type { Venue } from './venues'

export type { Venue }

export const CASH_UP_VENUES: Venue[] = ['garrison', 'spirits', 'bassment']

export const VENUE_LABEL: Record<Venue, string> = { garrison: 'Garrison', spirits: 'Spirits', bassment: 'Bassment' }

export const isVenue = (v: unknown): v is Venue => typeof v === 'string' && (CASH_UP_VENUES as string[]).includes(v)

export type DenomKey = '1p' | '2p' | '5p' | '10p' | '20p' | '50p' | '£1' | '£2' | '£5' | '£10' | '£20' | '£50'

export interface Denomination {
  key: DenomKey
  pence: number
  label: string
  kind: 'coin' | 'note'
}

export const DENOMINATIONS: readonly Denomination[] = [
  { key: '1p', pence: 1, label: '1p', kind: 'coin' },
  { key: '2p', pence: 2, label: '2p', kind: 'coin' },
  { key: '5p', pence: 5, label: '5p', kind: 'coin' },
  { key: '10p', pence: 10, label: '10p', kind: 'coin' },
  { key: '20p', pence: 20, label: '20p', kind: 'coin' },
  { key: '50p', pence: 50, label: '50p', kind: 'coin' },
  { key: '£1', pence: 100, label: '£1', kind: 'coin' },
  { key: '£2', pence: 200, label: '£2', kind: 'coin' },
  { key: '£5', pence: 500, label: '£5', kind: 'note' },
  { key: '£10', pence: 1000, label: '£10', kind: 'note' },
  { key: '£20', pence: 2000, label: '£20', kind: 'note' },
  { key: '£50', pence: 5000, label: '£50', kind: 'note' },
]

export const DENOM_KEYS = DENOMINATIONS.map(d => d.key) as [DenomKey, ...DenomKey[]]

const PENCE_OF = Object.fromEntries(DENOMINATIONS.map(d => [d.key, d.pence])) as Record<DenomKey, number>

export type Counts = Partial<Record<DenomKey, number>>

/** "12.5", "£12.50", "12,50", "12.", " 7 " → pence; anything else (negatives, exponents, 3+ decimals) → null */
export function parsePence(input: string): number | null {
  // A trailing point ("12.") is allowed so the box doesn't go red while someone types "12.50"
  const m = /^£?(\d{1,7})(?:[.,](\d{0,2}))?$/.exec(input.trim())
  if (!m) return null
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
}

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })

/** £12.50; signed: +£3.00 / −£3.00 (true minus), £0.00 */
export function formatPence(p: number, opts: { signed?: boolean } = {}): string {
  const s = gbp.format(Math.abs(p) / 100)
  if (p < 0) return `${opts.signed ? '−' : '-'}${s}`
  return opts.signed && p > 0 ? `+${s}` : s
}

/** A typed count of coins or notes: whole numbers only ("1.5" or "1e3" are refused, not misread); empty is 0 */
export function parseCount(input: string): number | null {
  const t = input.trim()
  if (t === '') return 0
  return /^\d{1,6}$/.test(t) ? Number(t) : null
}

export function countedPence(counts: Counts): number {
  return DENOMINATIONS.reduce((sum, d) => sum + (counts[d.key] ?? 0) * d.pence, 0)
}

/** A bag of coins by its value → how many coins; null if it isn't a whole number of them */
export function bagValueToCount(denom: DenomKey, valuePence: number): number | null {
  const each = PENCE_OF[denom]
  return valuePence >= 0 && valuePence % each === 0 ? valuePence / each : null
}

export interface CashUpInput {
  floatPence: number
  counts: Counts
  receipts: number[]
  payouts: number[]
  tillCashPence: number
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** + means up (more cash accounted for than the till says), − means down */
export function differencePence(i: CashUpInput): number {
  return countedPence(i.counts) + sum(i.receipts) + sum(i.payouts) - i.floatPence - i.tillCashPence
}

export type Verdict = 'ok' | 'off' | 'problem'

export const VERDICT_LABEL: Record<Verdict, string> = { ok: 'Makes sense', off: 'A bit off', problem: 'A problem' }

export const DEFAULT_LIMITS = { okPence: 500, offPence: 2500 }

export function verdictFor(overallPence: number, limits = DEFAULT_LIMITS): Verdict {
  const size = Math.abs(overallPence)
  if (size <= limits.okPence) return 'ok'
  if (size <= limits.offPence) return 'off'
  return 'problem'
}

/** Today's date (YYYY-MM-DD) in the UK */
export function londonToday(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now)
}

/** A real calendar date as YYYY-MM-DD (2026-02-30 is refused, not rolled into March) */
export const isDateKey = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T12:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

/** "2026-12-08" → "Tuesday 8 December" */
export function longDay(dateKey: string): string {
  return new Date(`${dateKey}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/London',
  })
}

/** "2026-12-08" → "8 Dec 2026" */
export function shortDay(dateKey: string): string {
  return new Date(`${dateKey}T12:00:00Z`)
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
    .replace(/ (\w{3})\w* /, ' $1 ')
}

interface AccessUser {
  role: string
  cashUpVenues?: string[] | null
}

const isManagerRole = (role: string) => role === 'manager' || role === 'admin'

/** Managers and admins: every venue. Anyone else: the venues ticked for them. */
export function cashUpVenuesFor(user: AccessUser): Venue[] {
  if (isManagerRole(user.role)) return [...CASH_UP_VENUES]
  return CASH_UP_VENUES.filter(v => user.cashUpVenues?.includes(v))
}

export function canCashUpVenue(user: AccessUser, venue: Venue): boolean {
  return cashUpVenuesFor(user).includes(venue)
}

/** A stock line's £ value: quantity (signed, + up / − down) × rough unit price, to the nearest penny */
export function stockLineValue(line: { quantity: number; unitPricePence: number }): number {
  const v = line.quantity * line.unitPricePence
  return Math.sign(v) * Math.round(Math.abs(v))
}

interface CashUpFigures {
  countedPence: number
  receiptsPence: number
  payoutsPence: number
  floatPence: number
  tillCashPence: number
  tillCardPence: number
  differencePence: number
}

export interface ReportTotals {
  countedPence: number
  receiptsPence: number
  payoutsPence: number
  floatPence: number
  tillCashPence: number
  tillCardPence: number
  cashDifferencePence: number
  stockDifferencePence: number
  overallPence: number
  verdict: Verdict
}

/** A period's totals: cash and stock up/down apart and together, and what we make of it */
export function reportTotals(
  cashUps: CashUpFigures[],
  stockLines: { quantity: number; unitPricePence: number }[],
  limits = DEFAULT_LIMITS
): ReportTotals {
  const add = (k: keyof CashUpFigures) => cashUps.reduce((s, c) => s + c[k], 0)
  const cashDifferencePence = add('differencePence')
  const stockDifferencePence = stockLines.reduce((s, l) => s + stockLineValue(l), 0)
  const overallPence = cashDifferencePence + stockDifferencePence
  return {
    countedPence: add('countedPence'),
    receiptsPence: add('receiptsPence'),
    payoutsPence: add('payoutsPence'),
    floatPence: add('floatPence'),
    tillCashPence: add('tillCashPence'),
    tillCardPence: add('tillCardPence'),
    cashDifferencePence,
    stockDifferencePence,
    overallPence,
    verdict: verdictFor(overallPence, limits),
  }
}

export type QuickRange = 'this-week' | 'last-week' | 'this-month' | 'last-month'

export const QUICK_RANGES: { key: QuickRange; label: string }[] = [
  { key: 'this-week', label: 'This week' },
  { key: 'last-week', label: 'Last week' },
  { key: 'this-month', label: 'This month' },
  { key: 'last-month', label: 'Last month' },
]

const keyOf = (d: Date) => d.toISOString().slice(0, 10)

/** Monday–Sunday weeks and calendar months around a date key */
export function quickRange(range: QuickRange, today: string): { from: string; to: string } {
  const d = new Date(`${today}T00:00:00Z`)
  if (range === 'this-week' || range === 'last-week') {
    const monday = new Date(d)
    monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - (range === 'last-week' ? 7 : 0))
    const sunday = new Date(monday)
    sunday.setUTCDate(monday.getUTCDate() + 6)
    return { from: keyOf(monday), to: keyOf(sunday) }
  }
  const month = d.getUTCMonth() - (range === 'last-month' ? 1 : 0)
  return {
    from: keyOf(new Date(Date.UTC(d.getUTCFullYear(), month, 1))),
    to: keyOf(new Date(Date.UTC(d.getUTCFullYear(), month + 1, 0))),
  }
}

/** Report reference: CU-GAR-20261207-20261213 (ALL for every venue) */
export function cashUpReference(venue: Venue | 'all', from: string, to: string) {
  return `CU-${venue.slice(0, 3).toUpperCase()}-${from.replace(/-/g, '')}-${to.replace(/-/g, '')}`
}

/** How far the phone's clock may be ahead of the server's and still match a send */
const SEND_CLOCK_SLACK_MS = 2 * 60 * 1000

/**
 * A send that comes back "already done" may be your own earlier send whose answer was lost
 * (signal dropped). It is if the live cash up is yours and was made after you first pressed send.
 */
export function isOwnEarlierSend(
  existing: { createdBy: string; createdAt: string } | null,
  userId: string,
  firstTriedAt: number | null
): boolean {
  if (!existing || firstTriedAt == null) return false
  return existing.createdBy === userId && Date.parse(existing.createdAt) >= firstTriedAt - SEND_CLOCK_SLACK_MS
}
