import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { parseYyyyMmDdLocal } from '@/lib/date-utils'
import { formatTime } from '@/lib/v2/format'
import type { CalendarEvent } from '@/lib/v2/events-data'
import { Surface } from '@/components/v2/ui/primitives'
import { EventPoster, VenueSticker, eventArt, posterWord } from './EventArt'

function RsvpTag({ event }: { event: CalendarEvent }) {
  if (event.myRsvp === 'going')
    return <span className="shrink-0 rounded-full bg-gl-green/[0.14] px-2 py-1 text-[11px] font-semibold text-gl-green">Going</span>
  if (event.myRsvp === 'maybe')
    return <span className="shrink-0 rounded-full bg-gl-amber/[0.14] px-2 py-1 text-[11px] font-semibold text-gl-amber">Maybe</span>
  return <ChevronRight className="size-4 shrink-0 text-gl-subtle" strokeWidth={2.2} />
}

/** Figma: event row (96:1915). Poster thumbnail with venue sticker, date, title, details. */
function EventRow({ event }: { event: CalendarEvent }) {
  const date = parseYyyyMmDdLocal(event.eventDate)
  const art = eventArt(event)
  const meta = [
    art.name ?? event.location,
    formatTime(event.eventTime),
    event.rsvpEnabled && event.going ? `${event.going} going` : null,
  ].filter(Boolean)

  return (
    <Link href={`/upcoming-events/${event.id}`} className="group block">
      <Surface className="flex items-center gap-3.5 overflow-visible p-2.5 transition-colors group-hover:border-white/15">
        <span className="relative shrink-0">
          <EventPoster event={event} className="size-[72px] rounded-xl" glowClassName="left-[40%] top-[-30%] w-[80%]">
            {!event.imageUrl && (
              <span className="absolute bottom-1.5 left-2 font-display text-[22px] font-black leading-none text-white">
                {posterWord(event.title).slice(0, 6)}
              </span>
            )}
          </EventPoster>
          <VenueSticker location={event.location} className="absolute -right-2.5 -top-2.5 size-9" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.1em] text-gl-subtle">
            {date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
          </span>
          <span className="truncate text-base font-semibold tracking-[-0.01em] text-gl-fg">{event.title}</span>
          {meta.length > 0 && <span className="truncate text-[13px] text-gl-muted">{meta.join('  ·  ')}</span>}
        </span>
        <RsvpTag event={event} />
      </Surface>
    </Link>
  )
}

/** Events grouped under month headings (Figma: "OCTOBER" in pink). */
export function EventsList({ events, empty }: { events: CalendarEvent[]; empty: string }) {
  if (events.length === 0) {
    return <Surface className="px-4 py-6 text-[15px] text-gl-muted">{empty}</Surface>
  }

  const groups: { label: string; events: CalendarEvent[] }[] = []
  for (const event of events) {
    const date = parseYyyyMmDdLocal(event.eventDate)
    const sameYear = date.getFullYear() === new Date().getFullYear()
    const label = date.toLocaleDateString('en-GB', sameYear ? { month: 'long' } : { month: 'long', year: 'numeric' })
    const last = groups[groups.length - 1]
    if (last?.label === label) last.events.push(event)
    else groups.push({ label, events: [event] })
  }

  return (
    <div className="flex flex-col gap-6">
      {groups.map(group => (
        <section key={group.label}>
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">{group.label}</h2>
          <div className="flex flex-col gap-2.5 pt-2.5">
            {group.events.map(event => (
              <EventRow key={event.id} event={event} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
