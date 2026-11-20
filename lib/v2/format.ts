/** "Just now", "2h", "Yesterday", "Mon", "Last week", "3 Sep" */
export function ago(iso: string) {
  const then = new Date(iso)
  const hours = Math.floor((Date.now() - then.getTime()) / 3_600_000)
  if (hours < 1) return 'Just now'
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return then.toLocaleDateString('en-GB', { weekday: 'short' })
  if (days < 14) return 'Last week'
  return then.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/** Strip light formatting (HTML tags, markdown marks) for one-line or clamped previews. */
export function plainText(text: string) {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/[*_#>`~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Rough reading time at ~220 words a minute, never below 1. */
export function readingMinutes(text: string) {
  const words = plainText(text).split(' ').filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

export const ROLE_LABEL: Record<string, string> = {
  staff: 'Staff',
  manager: 'Manager',
  admin: 'Admin',
  maintenance: 'Maintenance',
}

/** "19:00:00" → "7pm", "19:30" → "7:30pm" */
export function formatTime(time: string | null | undefined) {
  if (!time) return null
  const [h, m] = time.split(':').map(Number)
  if (Number.isNaN(h)) return null
  const suffix = h >= 12 ? 'pm' : 'am'
  const hour = h % 12 || 12
  return m ? `${hour}:${String(m).padStart(2, '0')}${suffix}` : `${hour}${suffix}`
}
