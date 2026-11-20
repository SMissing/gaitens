import type { User } from '@/types/database'
import type { CalendarEvent } from '@/lib/v2/events-data'
import { Column, Columns } from '@/components/v2/ui/Columns'
import { SectionLabel } from '@/components/v2/ui/primitives'
import { EventsList } from './EventsList'
import { EventFilters } from './EventsChrome'
import { RotaPanel } from './RotaPanel'
import { TimeOffSummary } from './TimeOffSummary'

/** Figma: Desktop · Calendar (113:2083). Events, your rota and time off side by side. */
export function CalendarDesktop({
  user,
  events,
  empty,
  basePath,
  day,
}: {
  user: User
  events: CalendarEvent[]
  empty: string
  /** The events page this is on, so rota day links stay here */
  basePath: string
  day: string
}) {
  return (
    <Columns>
      <Column className="gap-0">
        <SectionLabel className="text-gl-you">Events</SectionLabel>
        <div className="pb-[18px]">
          <EventFilters />
        </div>
        <EventsList events={events} empty={empty} />
      </Column>
      <Column className="gap-0">
        <SectionLabel className="text-gl-learn">Your rota</SectionLabel>
        <RotaPanel user={user} day={day} basePath={basePath} />
      </Column>
      <Column className="gap-0">
        <SectionLabel className="text-gl-manage">Time off</SectionLabel>
        <TimeOffSummary user={user} limit={3} moreHref="/holidays?all=1" />
      </Column>
    </Columns>
  )
}
