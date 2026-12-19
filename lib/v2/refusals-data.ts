import { createAdminClient } from '@/lib/db'
import { REFUSAL_REASONS, REFUSAL_VENUES, type Refusal, type RefusalReason, type RefusalVenue } from './refusals'

/** London-day bounds as UTC instants: from the start of `from` to the end of `to` (YYYY-MM-DD). */
function londonBounds(from: string | null, to: string | null) {
  // Offset of London from UTC on a given day, in minutes (0 or 60)
  const offset = (key: string) => {
    const noon = new Date(`${key}T12:00:00Z`)
    const london = new Date(noon.toLocaleString('en-US', { timeZone: 'Europe/London' }))
    const utc = new Date(noon.toLocaleString('en-US', { timeZone: 'UTC' }))
    return (london.getTime() - utc.getTime()) / 60000
  }
  const start = from ? new Date(Date.parse(`${from}T00:00:00Z`) - offset(from) * 60000).toISOString() : null
  const end = to ? new Date(Date.parse(`${to}T23:59:59.999Z`) - offset(to) * 60000).toISOString() : null
  return { start, end }
}

export interface RefusalFilter {
  venue: RefusalVenue | 'All'
  from: string | null
  to: string | null
}

export interface RefusalSummary {
  filter: RefusalFilter
  refusals: Refusal[]
  byVenue: Record<RefusalVenue, number>
  /** Reasons with at least one refusal, most first */
  byReason: { reason: RefusalReason; count: number }[]
}

/** Every refusal matching the filter, newest first, with counts. Managers only (callers check). */
export async function getRefusals(filter: RefusalFilter): Promise<RefusalSummary> {
  const { start, end } = londonBounds(filter.from, filter.to)
  let query = createAdminClient().from('refusals').select('*').order('refusedAt', { ascending: false })
  if (filter.venue !== 'All') query = query.eq('venue', filter.venue)
  if (start) query = query.gte('refusedAt', start)
  if (end) query = query.lte('refusedAt', end)
  const { data, error } = await query
  if (error) throw error

  const refusals = (data ?? []) as Refusal[]
  const byVenue = Object.fromEntries(REFUSAL_VENUES.map(v => [v, 0])) as Record<RefusalVenue, number>
  const reasons = new Map<RefusalReason, number>()
  for (const r of refusals) {
    byVenue[r.venue] = (byVenue[r.venue] ?? 0) + 1
    reasons.set(r.reason, (reasons.get(r.reason) ?? 0) + 1)
  }
  const byReason = REFUSAL_REASONS.filter(r => reasons.has(r))
    .map(reason => ({ reason, count: reasons.get(reason)! }))
    .sort((a, b) => b.count - a.count)

  return { filter, refusals, byVenue, byReason }
}
