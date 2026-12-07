import { createAdminClient } from '@/lib/db'
import { JOB_VENUES, venuesInText, type JobVenue, type ShiftJob } from './maintenance-jobs'

/**
 * A dated log of the maintenance done at one venue (or all of them) over a period,
 * for Manage · Maintenance log · Report and its PDF.
 *
 * Shifts closed since clock out started asking for jobs carry maintenance_shift_jobs rows with a venue.
 * Older shifts only have free-text notes, so for those each line of the notes that names the venue
 * (allowing for spelling slips like "basment") is used instead.
 */

export type ReportVenue = JobVenue | 'All'
export const REPORT_VENUES: ReportVenue[] = ['All', ...JOB_VENUES]

export interface ReportFilter {
  venue: ReportVenue
  /** London date keys (YYYY-MM-DD), inclusive. Omit for all time. */
  from?: string | null
  to?: string | null
}

export interface ReportJob {
  /** Stable id for leaving a job out of the PDF: the job row's id, or shiftId:line for old notes. */
  key: string
  /** Empty for an old note line that doesn't name a venue (only in an all-venues report). */
  venues: JobVenue[]
  text: string
}

export interface ReportDay {
  shiftId: string
  /** London date key of the shift */
  date: string
  clockInAt: string
  by: string
  jobs: ReportJob[]
}

export interface MaintenanceReport {
  filter: ReportFilter
  days: ReportDay[]
  jobCount: number
  people: string[]
}

type Row = {
  id: string
  clockInAt: string
  notes: string | null
  user: { name: string } | null
  jobs: Pick<ShiftJob, 'id' | 'venue' | 'description' | 'position'>[] | null
}

const KEY = /^\d{4}-\d{2}-\d{2}$/
export const isDateKey = (s: string | null | undefined): s is string => !!s && KEY.test(s)

export const londonKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/London' })

/** A day either side of the London range, in UTC, so the query never clips a shift; exact filtering is by London date. */
const pad = (key: string, days: number) => new Date(Date.parse(`${key}T12:00:00Z`) + days * 86_400_000).toISOString()

const tidy = (l: string) =>
  l
    .replace(/^[\s•*·-]+/, '')
    .replace(/\s+,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .replace(/[,.\s]+$/, '')
    .trim()
const cap = (l: string) => l.charAt(0).toUpperCase() + l.slice(1)

function jobsFor(row: Row, venue: ReportVenue): ReportJob[] {
  const structured = (row.jobs ?? []).slice().sort((a, b) => a.position - b.position)
  if (structured.length) {
    return structured.filter(j => venue === 'All' || j.venue === venue).map(j => ({ key: j.id, venues: [j.venue], text: j.description }))
  }
  // Older shift: free-text notes only. "Other" can't be told apart in free text.
  if (venue === 'Other') return []
  return (row.notes ?? '')
    .split('\n')
    .map(tidy)
    .filter(Boolean)
    .map((text, i) => ({ key: `${row.id}:${i}`, venues: venuesInText(text), text: cap(text) }))
    .filter(j => venue === 'All' || j.venues.includes(venue))
}

export async function getMaintenanceReport(filter: ReportFilter): Promise<MaintenanceReport> {
  const supabase = createAdminClient()
  const from = isDateKey(filter.from) ? filter.from : null
  const to = isDateKey(filter.to) ? filter.to : null

  const rows: Row[] = []
  const PAGE = 1000
  for (let page = 0; ; page++) {
    let q = supabase
      .from('maintenance_shifts')
      .select('id, clockInAt, notes, user:userId (name), jobs:maintenance_shift_jobs (id, venue, description, position)')
      .eq('status', 'closed')
      .order('clockInAt', { ascending: true })
      .range(page * PAGE, page * PAGE + PAGE - 1)
    if (from) q = q.gte('clockInAt', pad(from, -1))
    if (to) q = q.lte('clockInAt', pad(to, 1))
    const { data, error } = await q
    if (error) throw error
    rows.push(...((data ?? []) as unknown as Row[]))
    if (!data || data.length < PAGE) break
  }

  const days: ReportDay[] = []
  for (const row of rows) {
    const date = londonKey(row.clockInAt)
    if ((from && date < from) || (to && date > to)) continue
    const jobs = jobsFor(row, filter.venue)
    if (!jobs.length) continue
    days.push({ shiftId: row.id, date, clockInAt: row.clockInAt, by: row.user?.name ?? 'Unknown', jobs })
  }

  return summarise({ venue: filter.venue, from, to }, days)
}

function summarise(filter: ReportFilter, days: ReportDay[]): MaintenanceReport {
  return {
    filter,
    days,
    jobCount: days.reduce((n, d) => n + d.jobs.length, 0),
    people: Array.from(new Set(days.map(d => d.by))).sort(),
  }
}

/** The report without the jobs a manager unticked on review; shifts left with no jobs drop out. */
export function withoutJobs(report: MaintenanceReport, exclude: Iterable<string>): MaintenanceReport {
  const out = new Set(exclude)
  if (!out.size) return report
  const days = report.days.map(d => ({ ...d, jobs: d.jobs.filter(j => !out.has(j.key)) })).filter(d => d.jobs.length > 0)
  return summarise(report.filter, days)
}
