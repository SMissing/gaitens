/** Weekly maintenance jobs: shared types and date helpers (scripts/81). Client-safe. */

export interface WeeklyJob {
  id: string
  title: string
  /** null means all venues */
  venue: string | null
  /** ISO weekday: 1 = Monday ... 7 = Sunday */
  weekday: number
  notes: string | null
  active: boolean
  /** Ticked off this week */
  done: boolean
  doneByName: string | null
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

/** Today's date in London as YYYY-MM-DD, whatever timezone the server runs in. */
export function londonTodayKey(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** ISO weekday (1 = Monday) of a YYYY-MM-DD key. */
export function isoWeekday(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1
}

/** Monday of the week a YYYY-MM-DD key falls in. */
export function weekStartKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d - (isoWeekday(key) - 1)))
  return date.toISOString().slice(0, 10)
}

/** "Due today", "Overdue" or nothing, for a job not yet done this week. */
export function weeklyJobDue(job: Pick<WeeklyJob, 'weekday' | 'done'>, todayWeekday: number): 'today' | 'overdue' | null {
  if (job.done) return null
  if (job.weekday === todayWeekday) return 'today'
  if (job.weekday < todayWeekday) return 'overdue'
  return null
}

export function weeklyJobMeta(job: Pick<WeeklyJob, 'venue' | 'weekday'>) {
  return `${job.venue ?? 'All venues'}  ·  every ${WEEKDAYS[job.weekday - 1]}`
}
