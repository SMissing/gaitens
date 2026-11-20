/** Checkpoint timing rules (scripts/76-create-checkpoints.sql). Pure functions, safe anywhere. */

export interface Checkpoint {
  id: string
  name: string
  venue: string | null
  token: string
  intervalMinutes: number
  activeFrom: string | null
  activeTo: string | null
  active: boolean
  createdAt: string
}

/** Minutes after a missed due time before managers are told (Figma note: "later by 10 minutes"). */
export const GRACE_MINUTES = 10

const MIN = 60_000

function toMinutes(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** Minutes since midnight, UK time. */
export function ukMinutes(now: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value ?? 0)
  return get('hour') * 60 + get('minute')
}

/**
 * When the current active window started, or null if the checkpoint is outside its window
 * right now. A checkpoint with no window is always active (window "started" when it was made).
 */
export function windowStart(cp: Checkpoint, now: Date): Date | null {
  if (!cp.active) return null
  if (!cp.activeFrom || !cp.activeTo) return new Date(cp.createdAt)
  const from = toMinutes(cp.activeFrom)
  const to = toMinutes(cp.activeTo)
  const m = ukMinutes(now)
  const inside = from <= to ? m >= from && m < to : m >= from || m < to
  if (!inside) return null
  const sinceStart = m >= from ? m - from : m + 1440 - from
  return new Date(now.getTime() - sinceStart * MIN)
}

export type CheckState = 'off' | 'ok' | 'due' | 'late'

/** When the next check is due and how things stand now. */
export function checkStatus(cp: Checkpoint, lastScanAt: string | null, now = new Date()) {
  const start = windowStart(cp, now)
  if (!start) return { state: 'off' as CheckState, dueAt: null }
  const last = lastScanAt ? new Date(lastScanAt) : null
  const from = last && last > start ? last : start
  const dueAt = new Date(from.getTime() + cp.intervalMinutes * MIN)
  const state: CheckState =
    now < dueAt ? 'ok' : now.getTime() < dueAt.getTime() + GRACE_MINUTES * MIN ? 'due' : 'late'
  return { state, dueAt }
}

export function formatClock(d: Date) {
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })
}

export function describeWindow(cp: Pick<Checkpoint, 'activeFrom' | 'activeTo' | 'intervalMinutes'>) {
  const every =
    cp.intervalMinutes % 60 === 0
      ? `Every ${cp.intervalMinutes / 60 === 1 ? 'hour' : `${cp.intervalMinutes / 60} hours`}`
      : `Every ${cp.intervalMinutes} min`
  return cp.activeFrom && cp.activeTo ? `${every}, ${cp.activeFrom.slice(0, 5)}–${cp.activeTo.slice(0, 5)}` : `${every}, all day`
}
