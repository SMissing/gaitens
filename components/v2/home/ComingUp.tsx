import Link from 'next/link'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { EventPoster, eventArt } from '@/components/v2/calendar/EventArt'
import { parseYyyyMmDdLocal } from '@/lib/date-utils'
import { formatTime } from '@/lib/v2/format'
import type { CalendarEvent } from '@/lib/v2/events-data'

function EventPill({ event }: { event: CalendarEvent }) {
  if (event.rsvpEnabled) {
    return event.myRsvp === 'going' ? (
      <span className="shrink-0 rounded-full bg-gl-green/[0.14] px-2.5 py-[5px] text-xs font-semibold text-gl-green">Going</span>
    ) : (
      <span className="shrink-0 rounded-full bg-gl-raised px-2.5 py-[5px] text-xs font-semibold text-gl-fg">Going?</span>
    )
  }
  const time = formatTime(event.eventTime)
  return time ? (
    <span className="shrink-0 rounded-full bg-gl-raised px-2.5 py-[5px] text-xs font-semibold text-gl-fg">{time}</span>
  ) : null
}

/** Figma: Coming up event card (96:1837). */
function EventCard({ event }: { event: CalendarEvent }) {
  const date = parseYyyyMmDdLocal(event.eventDate)
  const month = date.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()
  const when = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const where = eventArt(event).name ?? event.location

  return (
    <Link href={`/upcoming-events/${event.id}`} className="group w-[260px] shrink-0 snap-start">
      <Surface className="transition-colors group-hover:border-white/15">
        <EventPoster event={event} className="h-[120px]" glowClassName="left-[110px] top-[-60px] w-[200px]">
          <span className="absolute left-3.5 top-3 flex flex-col items-center rounded-[10px] bg-black/45 px-2 py-1">
            <span className="font-display text-[9px] font-bold tracking-[0.1em] text-white/70">{month}</span>
            <span className="text-[17px] font-bold leading-[18px] text-white">{date.getDate()}</span>
          </span>
          <p className="absolute inset-x-3.5 bottom-4 truncate font-display text-[30px] font-black uppercase leading-[30px] text-white">
            {event.title}
          </p>
        </EventPoster>
        <div className="flex items-center justify-between gap-2 px-3.5 py-3">
          <span className="truncate text-[13px] font-medium text-gl-muted">{[when, where].filter(Boolean).join('  ·  ')}</span>
          <EventPill event={event} />
        </div>
      </Surface>
    </Link>
  )
}

/** Figma: "Coming up" (96:1832). Next events, scrolling sideways. */
export function ComingUp({ events }: { events: CalendarEvent[] }) {
  return (
    <section>
      <SectionLabel className="text-gl-manage" aside="Calendar" asideHref="/upcoming-events">
        Coming up
      </SectionLabel>
      {events.length === 0 ? (
        <Surface className="px-3.5 py-5 text-[15px] text-gl-muted">No events planned yet.</Surface>
      ) : (
        <div className="scrollbar-hide -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 scroll-px-4">
          {events.map(event => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  )
}
