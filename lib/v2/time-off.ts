/** Client-safe helpers for the V2 Time off screens. Dates are local YYYY-MM-DD strings. */

export type DayStatus = 'green' | 'yellow' | 'red'

/** Legend labels and colours (Figma handoff: "Traffic light"). */
export const STATUS: Record<DayStatus, { label: string; text: string; bg: string; dot: string }> = {
  green: { label: 'Available', text: 'text-gl-green', bg: 'bg-gl-green', dot: '#3ADD89' },
  yellow: { label: 'Limited', text: 'text-gl-amber', bg: 'bg-gl-amber', dot: '#FFB547' },
  red: { label: 'Unavailable', text: 'text-gl-red', bg: 'bg-gl-red', dot: '#FF5A5A' },
}

export function toKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function fromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, n: number) {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** Every date key from start to end inclusive. */
export function daysBetween(start: string, end: string) {
  const out: string[] = []
  for (let k = start; k <= end; k = addDays(k, 1)) out.push(k)
  return out
}

export function dayCount(start: string, end: string) {
  return daysBetween(start, end).length
}

export function todayKey() {
  return toKey(new Date())
}

/** "Mon 20", "Mon 20 – Wed 22", "Fri 24 Oct – Sun 26 Oct" when months differ */
export function rangeLabel(start: string, end: string, withMonth = false) {
  const a = fromKey(start)
  const b = fromKey(end)
  const showMonth = withMonth || a.getMonth() !== b.getMonth()
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', ...(showMonth && { month: 'short' }) })
  return start === end ? fmt(a) : `${fmt(a)} – ${fmt(b)}`
}
