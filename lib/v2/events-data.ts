import { createAdminClient, createServerClient } from '@/lib/db'
import type { EventRsvpStatus, UpcomingEvent, User } from '@/types/database'

export interface CalendarEvent extends UpcomingEvent {
  going: number
  maybe: number
  myRsvp: EventRsvpStatus | null
}

function today() {
  return new Date().toISOString().split('T')[0]
}

/** Attach RSVP counts and the viewer's own RSVP (event_rsvps is service-role only). */
async function withRsvps(user: User, events: UpcomingEvent[]): Promise<CalendarEvent[]> {
  const ids = events.filter(e => e.rsvpEnabled).map(e => e.id)
  const { data: rsvps } = ids.length
    ? await createAdminClient().from('event_rsvps').select('eventId, userId, status').in('eventId', ids)
    : { data: [] as { eventId: string; userId: string; status: EventRsvpStatus }[] }

  return events.map(e => {
    const mine = (rsvps ?? []).filter(r => r.eventId === e.id)
    return {
      ...e,
      going: mine.filter(r => r.status === 'going').length,
      maybe: mine.filter(r => r.status === 'maybe').length,
      myRsvp: mine.find(r => r.userId === user.id)?.status ?? null,
    }
  })
}

export async function getEvents(user: User, when: 'upcoming' | 'past', limit?: number): Promise<CalendarEvent[]> {
  const supabase = createServerClient()
  let query = supabase.from('upcoming_events').select('*')
  query =
    when === 'upcoming'
      ? query
          .gte('eventDate', today())
          .order('eventDate', { ascending: true })
          .order('eventTime', { ascending: true, nullsFirst: false })
      : query.lt('eventDate', today()).order('eventDate', { ascending: false })
  if (limit) query = query.limit(limit)

  const { data, error } = await query
  if (error) console.error('Error fetching events:', error)
  return withRsvps(user, (data ?? []) as UpcomingEvent[])
}

export async function getEvent(user: User, id: string): Promise<CalendarEvent | null> {
  const { data } = await createServerClient().from('upcoming_events').select('*').eq('id', id).maybeSingle()
  if (!data) return null
  const [event] = await withRsvps(user, [data as UpcomingEvent])
  return event
}

export function isPast(event: UpcomingEvent) {
  return event.eventDate < today()
}
