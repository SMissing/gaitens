/** Refusals log (scripts/85): shared options, labels and date helpers. Client-safe. */

export const REFUSAL_VENUES = ['Garrison', 'Spirits', 'Bassment'] as const
export type RefusalVenue = (typeof REFUSAL_VENUES)[number]

export const REFUSAL_REASONS = ['no_id', 'fake_id', 'too_drunk', 'proxy', 'barred', 'other'] as const
export type RefusalReason = (typeof REFUSAL_REASONS)[number]

export const REFUSAL_ITEMS = ['alcohol', 'entry', 'vape', 'other'] as const
export type RefusalItem = (typeof REFUSAL_ITEMS)[number]

/** Short label for the form tiles (Figma: Log a refusal 136:367) */
export const REASON_SHORT: Record<RefusalReason, string> = {
  no_id: 'No ID',
  fake_id: 'Fake ID',
  too_drunk: 'Too drunk',
  proxy: 'Proxy sale',
  barred: 'Barred',
  other: 'Other',
}

/** Longer label for the review screen and PDF (Figma: Refusals review 139:705) */
export const REASON_LONG: Record<RefusalReason, string> = {
  no_id: 'No ID',
  fake_id: 'Fake or borrowed ID',
  too_drunk: 'Too drunk',
  proxy: 'Buying for someone else',
  barred: 'Barred',
  other: 'Other',
}

export const ITEM_LABEL: Record<RefusalItem, string> = {
  alcohol: 'Alcohol',
  entry: 'Entry',
  vape: 'Vape',
  other: 'Other',
}

export interface Refusal {
  id: string
  venue: RefusalVenue
  reason: RefusalReason
  item: RefusalItem
  description: string | null
  loggedBy: string | null
  loggedByName: string
  refusedAt: string
  createdAt: string
}

/** The venue a staff site points at, if it is one of the three */
export function refusalVenueOf(site: string | null | undefined): RefusalVenue | null {
  const l = site?.toLowerCase() ?? ''
  return REFUSAL_VENUES.find(v => l.includes(v.toLowerCase())) ?? null
}

export const TZ = 'Europe/London'

/** "Tue 21:42" */
export function shortWhen(iso: string) {
  const d = new Date(iso)
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: TZ })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
  return `${day} ${time}`
}

/** "Tue 15 Dec  ·  21:42" */
export function longWhen(iso: string) {
  const d = new Date(iso)
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
  return `${day}  ·  ${time}`
}

/** "Sam M." from "Sam Missing" */
export function shortName(name: string) {
  const parts = name.trim().split(/\s+/)
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] ?? ''
}
