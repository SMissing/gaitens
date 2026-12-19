import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { ArrowLeft, CalendarDays, MapPin, Pencil, Users } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { parseYyyyMmDdLocal } from '@/lib/date-utils'
import { formatTime } from '@/lib/v2/format'
import { getEvent, isPast } from '@/lib/v2/events-data'
import { EventPoster, eventArt } from '@/components/v2/calendar/EventArt'
import { RsvpButtons } from '@/components/v2/calendar/RsvpButtons'

function InfoRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-gl-hairline bg-gl-surface text-gl-fg [&_svg]:size-[18px]">
        {icon}
      </span>
      <span className="text-[15px] font-medium text-gl-fg">{children}</span>
    </div>
  )
}

/** Figma: Calendar · Event (62:452). Poster hero, details, then the RSVP row when it is on. */
export default async function EventPage({ params }: { params: { id: string } }) {
  const user = await requireAuth()
  const event = await getEvent(user, params.id)
  if (!event) notFound()

  const past = isPast(event)
  const art = eventArt(event)
  const isManager = user.role === 'manager' || user.role === 'admin'
  const date = parseYyyyMmDdLocal(event.eventDate).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  const kicker = [art.name, event.rsvpEnabled ? 'Staff event' : null, past ? 'Past' : null].filter(Boolean)

  return (
    <article className="relative mx-auto min-h-dvh w-full max-w-[720px] lg:pt-8">
      <EventPoster
        event={event}
        className="h-[330px] lg:mx-8 lg:rounded-[20px]"
        glowClassName="left-[38%] top-[-12%] w-[82%]"
      >
        <div className="absolute inset-x-4 top-[max(calc(env(safe-area-inset-top)+12px),56px)] flex items-center justify-between lg:top-4">
          <Link
            href={past ? '/past-events' : '/upcoming-events'}
            aria-label="Back to events"
            className="flex size-9 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
          >
            <ArrowLeft className="size-[18px]" strokeWidth={2.2} />
          </Link>
          {isManager && (
            <Link
              href={`/upcoming-events/${event.id}/edit`}
              className="flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-black/60"
            >
              <Pencil className="size-3.5" />
              Edit
            </Link>
          )}
        </div>
        <div className="absolute inset-x-5 bottom-5">
          {kicker.length > 0 && (
            <p className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">{kicker.join('  ·  ')}</p>
          )}
          <h1 className="line-clamp-3 font-display text-[60px] font-black uppercase leading-[54px] text-white">{event.title}</h1>
        </div>
      </EventPoster>

      <div className="flex flex-col gap-3.5 px-5 pb-4 pt-5 lg:px-8">
        <InfoRow icon={<CalendarDays />}>{[date, formatTime(event.eventTime)].filter(Boolean).join('  ·  ')}</InfoRow>
        {event.location && <InfoRow icon={<MapPin />}>{event.location}</InfoRow>}
        {event.rsvpEnabled && (
          <InfoRow icon={<Users />}>
            {event.going === 0 ? 'No one has said yet' : `${event.going} ${past ? 'went' : 'going'}`}
            {event.maybe > 0 && <span className="text-gl-muted">{`  ·  ${event.maybe} maybe`}</span>}
          </InfoRow>
        )}
      </div>

      {event.description && (
        <p className="whitespace-pre-line px-5 pb-5 text-[15px] leading-[22px] text-gl-muted lg:px-8">{event.description}</p>
      )}

      {event.rsvpEnabled && !past && (
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <RsvpButtons eventId={event.id} current={event.myRsvp} />
        </div>
      )}
    </article>
  )
}
