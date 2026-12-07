import { z } from 'zod'

/** Where a maintenance job was done. Matches the CHECK on maintenance_shift_jobs.venue. */
export const JOB_VENUES = ['Garrison', 'Spirits', 'Bassment', 'Other'] as const
export type JobVenue = (typeof JOB_VENUES)[number]

/** One job logged at clock out (row of maintenance_shift_jobs). */
export interface ShiftJob {
  id: string
  shiftId: string
  venue: JobVenue
  description: string
  position: number
  requestId: string | null
  createdAt: string
}

export const shiftJobInput = z.object({
  venue: z.enum(JOB_VENUES),
  description: z.string().trim().min(1).max(500),
  requestId: z.string().uuid().nullable().optional(),
})
export type ShiftJobInput = z.infer<typeof shiftJobInput>

/** Fix requests store the venue name; anything else counts as Other. */
export function jobVenueOf(venue: string | null | undefined): JobVenue {
  return (JOB_VENUES as readonly string[]).includes(venue ?? '') ? (venue as JobVenue) : 'Other'
}

/**
 * The jobs as plain text for maintenance_shifts.notes, so the V1 log and anywhere else
 * that reads notes still shows what was done:
 *   • Fixed ropes (Bassment)
 *   …
 *   <anything else they wrote>
 */
export function notesFromJobs(jobs: Pick<ShiftJobInput, 'venue' | 'description'>[], extra?: string | null) {
  const lines = jobs.map(j => `• ${j.description} (${j.venue})`)
  const tail = extra?.trim()
  return [lines.join('\n'), tail].filter(Boolean).join('\n\n') || null
}

/** Stock runs and deliveries ("Stick" is a common slip; a "stock room door" repair isn't one). */
export const isStockJob = (text: string) => /\b(stock|stick)\b(?! room)/i.test(text)

/** Lower case letters only, doubled letters collapsed ("Bassment" → "basment"). */
const squash = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1')

function within1(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  let j = 0
  let edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
      continue
    }
    if (++edits > 1) return false
    if (a.length > b.length) i++
    else if (b.length > a.length) j++
    else {
      i++
      j++
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1
}

const NAMED = JOB_VENUES.filter(v => v !== 'Other').map(v => ({ venue: v, key: squash(v) }))

/**
 * Venues named in a line of old free-text notes, allowing for one slip in spelling
 * ("basment", "basement", "garison", "spirit"). Used for shifts logged before jobs had a venue.
 */
export function venuesInText(line: string): JobVenue[] {
  const words = line.split(/[^A-Za-z']+/).map(squash).filter(w => w.length >= 5)
  return NAMED.filter(n => words.some(w => within1(w, n.key))).map(n => n.venue)
}
