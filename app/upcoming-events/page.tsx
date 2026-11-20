import { requireAuth } from '@/lib/auth'
import { getEvents } from '@/lib/v2/events-data'
import { todayKey } from '@/lib/v2/time-off'
import { CalendarLayout } from '@/components/v2/calendar/CalendarLayout'
import { CalendarDesktop } from '@/components/v2/calendar/CalendarDesktop'
import { EventsList } from '@/components/v2/calendar/EventsList'
import { AddEventLink, EventFilters } from '@/components/v2/calendar/EventsChrome'

/** Figma: Calendar · Events (96:1872), and Desktop · Calendar (113:2083) at lg. */
export default async function UpcomingEventsPage({ searchParams }: { searchParams: { day?: string } }) {
  const user = await requireAuth()
  const events = await getEvents(user, 'upcoming')
  const isManager = user.role === 'manager' || user.role === 'admin'
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day ?? '') ? searchParams.day! : todayKey()
  const empty = 'Nothing planned yet. Check back soon.'

  return (
    <CalendarLayout
      action={isManager && <AddEventLink />}
      filters={<EventFilters />}
      subtitle="Events, your shifts and time off, side by side"
      desktop={<CalendarDesktop user={user} events={events} empty={empty} basePath="/upcoming-events" day={day} />}
    >
      <EventsList events={events} empty={empty} />
    </CalendarLayout>
  )
}
