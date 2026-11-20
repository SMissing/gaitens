export type Venue = 'garrison' | 'spirits' | 'bassment'

/** Which venue something is at, from free text like an event location or a staff site. */
export function venueFromText(text: string | null | undefined): Venue | null {
  const l = text?.toLowerCase() ?? ''
  if (l.includes('garrison')) return 'garrison'
  if (l.includes('spirits')) return 'spirits'
  if (l.includes('bassment') || l.includes('basement')) return 'bassment'
  return null
}
