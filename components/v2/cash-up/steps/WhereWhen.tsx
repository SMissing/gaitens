'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers */
import Link from 'next/link'
import { AlertTriangle, CalendarDays, Check, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { VENUE_LABEL, longDay, type Venue } from '@/lib/v2/cash-up'
import { VENUES } from '@/components/v2/calendar/EventArt'
import type { Till } from '@/types/database'
import { BigChoice, StepTitle } from '../parts'

export function WhereStep({
  venues,
  tills,
  venue,
  tillId,
  onVenue,
  onTill,
  isManager,
}: {
  isManager: boolean
  venues: Venue[]
  tills: Till[]
  venue: Venue | null
  tillId: string | null
  onVenue: (v: Venue) => void
  onTill: (id: string) => void
}) {
  const here = tills.filter(t => t.venue === venue)
  return (
    <div className="flex flex-col">
      <StepTitle kicker="Let’s cash up" title={venues.length > 1 ? 'Where are you?' : 'Which till?'} />
      {venues.length > 1 && (
        <div className="mb-6 grid grid-cols-3 gap-2">
          {venues.map(v => {
            const art = VENUES.find(a => a.key === v)!
            const on = venue === v
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => onVenue(v)}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-[18px] border px-2 py-4 text-[15px] font-semibold transition-transform active:scale-95',
                  on ? 'border-gl-yellow text-gl-fg' : 'border-gl-hairline bg-gl-surface text-gl-muted'
                )}
                style={on ? { background: art.gradient } : undefined}
              >
                <img src={art.sticker} alt="" width={44} height={44} className="size-11" />
                {VENUE_LABEL[v]}
              </button>
            )
          })}
        </div>
      )}
      {venue && (
        <>
          {venues.length > 1 && <p className="pb-2.5 text-sm font-semibold text-gl-muted">Which till?</p>}
          {here.length === 0 ? (
            <div className="flex flex-col gap-3 rounded-[18px] border border-gl-amber/50 bg-gl-amber/[0.1] p-4">
              <p className="text-[15px] text-gl-fg">
                No tills set up at {VENUE_LABEL[venue]} yet.{' '}
                {isManager ? 'Add them first, then come back here.' : 'Ask a manager to add them.'}
              </p>
              {isManager && (
                <Link href="/manage/cash-up/tills" className="rounded-[14px] bg-gl-yellow px-4 py-3 text-center text-base font-semibold text-gl-ink">
                  Set up tills
                </Link>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {here.map(t => (
                <BigChoice key={t.id} selected={tillId === t.id} onClick={() => onTill(t.id)}>
                  <span className="flex-1">{t.name}</span>
                  {tillId === t.id && <Check className="size-5 text-gl-yellow" strokeWidth={3} />}
                </BigChoice>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export interface Existing {
  id: string
  createdBy: string
  createdByName: string
  createdAt: string
}

/** The date is always picked by hand (most cash ups happen after midnight); a done till and day is flagged straight away. */
export function WhenStep({
  tillName,
  date,
  today,
  existing,
  isManager,
  replacing,
  onDate,
  onReplace,
}: {
  tillName: string
  date: string | null
  today: string
  /** undefined while checking */
  existing: Existing | null | undefined
  isManager: boolean
  replacing: boolean
  onDate: (d: string | null) => void
  onReplace: (replace: boolean) => void
}) {
  const doneAt = existing ? new Date(existing.createdAt).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <div className="flex flex-col">
      <StepTitle kicker={tillName} title="Which day’s takings?">
        Pick the day the till was trading, not today’s date if it’s gone midnight.
      </StepTitle>
      <label className="relative flex items-center gap-3 rounded-[18px] border border-gl-hairline bg-gl-surface px-4 py-4 focus-within:border-white/40">
        <CalendarDays className="size-6 shrink-0 text-gl-muted" />
        <input
          type="date"
          value={date ?? ''}
          max={today}
          onChange={e => onDate(e.target.value || null)}
          aria-label="Trading date"
          className="w-full min-w-0 bg-transparent text-xl font-semibold text-gl-fg [color-scheme:dark] focus:outline-none"
        />
      </label>

      {date ? (
        <p className="mt-5 text-center font-display text-[30px] font-black uppercase leading-[34px] text-gl-fg">{longDay(date)}</p>
      ) : (
        <p className="mt-5 text-center text-[15px] text-gl-subtle">Tap above to pick the date.</p>
      )}

      {date && existing === undefined && <p className="mt-4 text-center text-sm text-gl-muted">Checking…</p>}

      {date && existing && (
        <div className="cu-pop mt-5 flex flex-col gap-3 rounded-[18px] border border-gl-amber/50 bg-gl-amber/[0.12] p-4">
          <p className="flex items-center gap-2 font-display text-lg font-black uppercase tracking-[0.04em] text-gl-amber">
            <AlertTriangle className="size-5" /> Already done
          </p>
          <p className="text-[15px] text-gl-fg">
            {existing.createdByName} cashed up {tillName} for this day ({doneAt}).
          </p>
          {isManager ? (
            <button
              type="button"
              aria-pressed={replacing}
              onClick={() => onReplace(!replacing)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-[14px] px-4 py-3 text-[15px] font-semibold',
                replacing ? 'bg-gl-amber text-gl-ink' : 'border border-gl-amber/50 text-gl-amber'
              )}
            >
              <RefreshCw className="size-4" />
              {replacing ? 'Replacing it: the old one is kept on record' : 'Replace it with a new count'}
            </button>
          ) : (
            <p className="text-sm text-gl-muted">Check the date and till. If it needs redoing, ask a manager.</p>
          )}
        </div>
      )}
    </div>
  )
}
