import { requireAuth } from '@/lib/auth'
import { getEvents } from '@/lib/v2/events-data'
import { todayKey } from '@/lib/v2/time-off'
import { CalendarLayout } from '@/components/v2/calendar/CalendarLayout'
import { CalendarDesktop } from '@/components/v2/calendar/CalendarDesktop'
import { EventsList } from '@/components/v2/calendar/EventsList'
import { AddEventLink, EventFilters } from '@/components/v2/calendar/EventsChrome'

/** Figma: Calendar · Events with the Past chip selected. */
export default async function PastEventsPage({ searchParams }: { searchParams: { day?: string } }) {
  const user = await requireAuth()
  const events = await getEvents(user, 'past')
  const isManager = user.role === 'manager' || user.role === 'admin'
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day ?? '') ? searchParams.day! : todayKey()
  const empty = 'No past events yet.'

  return (
    <CalendarLayout
      action={isManager && <AddEventLink />}
      filters={<EventFilters />}
      subtitle="Events, your shifts and time off, side by side"
      desktop={<CalendarDesktop user={user} events={events} empty={empty} basePath="/past-events" day={day} />}
    >
      <EventsList events={events} empty={empty} />
    </CalendarLayout>
  )
}
