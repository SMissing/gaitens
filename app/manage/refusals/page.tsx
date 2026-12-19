import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { logAccess } from '@/lib/v2/access-log'
import { cn } from '@/lib/utils'
import { addDays, fromKey } from '@/lib/v2/time-off'
import { londonTodayKey, weekStartKey } from '@/lib/v2/weekly-jobs'
import { REASON_LONG, REFUSAL_VENUES, type RefusalVenue } from '@/lib/v2/refusals'
import { getRefusals } from '@/lib/v2/refusals-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { RefusalList } from '@/components/v2/refusals/RefusalList'
import { ExportSheet } from '@/components/v2/refusals/ExportSheet'
import { PopNumber } from '@/components/v2/ui/PopNumber'

export const metadata = { title: 'Refusals' }

const KEY = /^\d{4}-\d{2}-\d{2}$/

/** Venue dot and tile colours (Figma: Refusals review 139:824, 139:840) */
const VENUE_TONE: Record<RefusalVenue, { dot: string; tile: string; text: string }> = {
  Garrison: { dot: 'bg-garrison-cyan', tile: 'bg-garrison-cyan/[0.12]', text: 'text-garrison-cyan' },
  Spirits: { dot: 'bg-spirits-cyan', tile: 'bg-spirits-cyan/[0.12]', text: 'text-spirits-cyan' },
  Bassment: { dot: 'bg-bassment-violet', tile: 'bg-bassment-violet/[0.12]', text: 'text-bassment-violet' },
}

const short = (key: string) => fromKey(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

function href(venue: RefusalVenue | 'All', week: string, thisWeek: string) {
  const qs = new URLSearchParams()
  if (venue !== 'All') qs.set('venue', venue)
  if (week !== thisWeek) qs.set('week', week)
  const s = qs.toString()
  return `/manage/refusals${s ? `?${s}` : ''}`
}

/**
 * Figma: Refusals review (139:705). Managers see a week of refusals by venue and reason,
 * step back through older weeks (refusals are kept forever), and export a PDF.
 */
export default async function RefusalsPage({ searchParams }: { searchParams: { venue?: string; week?: string } }) {
  const user = await requireManager()

  const venue = (REFUSAL_VENUES as readonly string[]).includes(searchParams.venue ?? '') ? (searchParams.venue as RefusalVenue) : 'All'
  const thisWeek = weekStartKey(londonTodayKey())
  const requested = KEY.test(searchParams.week ?? '') ? weekStartKey(searchParams.week!) : thisWeek
  const week = requested > thisWeek ? thisWeek : requested
  const weekEnd = addDays(week, 6)

  const [{ refusals, byVenue, byReason }] = await Promise.all([
    getRefusals({ venue, from: week, to: weekEnd }),
    logAccess(user, { resource: 'refusals', venue: venue === 'All' ? null : venue, detail: `week of ${week}` }),
  ])
  const most = byReason[0]?.count ?? 0

  const weekLabel = week === thisWeek ? 'This week' : addDays(week, 7) === thisWeek ? 'Last week' : `${short(week)} – ${short(weekEnd)}`
  const venueLabel = venue === 'All' ? 'all venues' : venue

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Refusals"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          titleClassName="text-[46px] leading-[43px]"
          action={<ExportSheet initialVenue={venue} />}
        >
          <div className="-mt-3 flex items-center gap-2 px-5 pb-4 lg:px-8">
            <p className="flex-1 whitespace-pre text-[15px] text-gl-muted">{`${weekLabel}  ·  ${venueLabel}`}</p>
            <Link
              href={href(venue, addDays(week, -7), thisWeek)}
              scroll={false}
              aria-label="Previous week"
              className="flex size-9 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg"
            >
              <ChevronLeft className="size-[18px]" />
            </Link>
            {week < thisWeek ? (
              <Link
                href={href(venue, addDays(week, 7), thisWeek)}
                scroll={false}
                aria-label="Next week"
                className="flex size-9 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg"
              >
                <ChevronRight className="size-[18px]" />
              </Link>
            ) : (
              <span className="size-9" aria-hidden />
            )}
          </div>
        </SubPageHeader>

        <div className="stagger-in flex flex-col gap-[22px] px-4 pb-10 lg:px-8">
          <div className="flex flex-col gap-3.5">
            {/* Filters are pills (Figma rule: pills for filters and status only) */}
            <nav aria-label="Venue" className="flex flex-wrap gap-2">
              {(['All', ...REFUSAL_VENUES] as const).map(v => {
                const on = v === venue
                return (
                  <Link
                    key={v}
                    href={href(v, week, thisWeek)}
                    scroll={false}
                    aria-current={on ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full border px-3 py-[7px] text-[13px] font-semibold transition-colors',
                      on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg hover:bg-gl-raised'
                    )}
                  >
                    {v !== 'All' && <span aria-hidden className={cn('size-2.5 rounded-full', VENUE_TONE[v].dot)} />}
                    {v}
                  </Link>
                )
              })}
            </nav>

            <Surface className="flex flex-col gap-3 rounded-[20px] p-4">
              <p className="flex items-end gap-2">
                <span className="text-[44px] font-bold leading-none tracking-[-0.04em] text-gl-fg"><PopNumber value={refusals.length} /></span>
                <span className="pb-1 text-base font-medium text-gl-muted">
                  {refusals.length === 1 ? 'refusal' : 'refusals'} {week === thisWeek ? 'this week' : 'that week'}
                </span>
              </p>
              {venue === 'All' && (
                <div className="grid grid-cols-3 gap-2">
                  {REFUSAL_VENUES.map(v => (
                    <Link
                      key={v}
                      href={href(v, week, thisWeek)}
                      scroll={false}
                      className={cn('flex flex-col gap-0.5 rounded-[12px] px-3 py-2.5', VENUE_TONE[v].tile)}
                    >
                      <span className={cn('text-[22px] font-bold', VENUE_TONE[v].text)}><PopNumber value={byVenue[v]} /></span>
                      <span className="text-xs font-medium text-gl-muted">{v}</span>
                    </Link>
                  ))}
                </div>
              )}
            </Surface>
          </div>

          {byReason.length > 0 && (
            <section>
              <SectionLabel className="text-gl-you">By reason</SectionLabel>
              <Surface className="flex flex-col gap-2.5 p-3.5">
                {byReason.map(({ reason, count }) => (
                  <div key={reason} className="flex items-center gap-2.5">
                    <span className="w-[150px] shrink-0 truncate text-[13px] text-gl-muted">{REASON_LONG[reason]}</span>
                    <span className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className="h-2.5 rounded-[5px] bg-gl-you"
                        style={{ width: `max(10px, calc((100% - 2rem) * ${count / most}))` }}
                      />
                      <span className="text-[13px] font-semibold text-gl-fg">{count}</span>
                    </span>
                  </div>
                ))}
              </Surface>
            </section>
          )}

          <section>
            <SectionLabel className="text-gl-you">Latest</SectionLabel>
            {refusals.length === 0 ? (
              <Surface className="px-4 py-6 text-center text-[15px] text-gl-muted">
                No refusals logged {week === thisWeek ? 'yet this week' : 'that week'}
                {venue === 'All' ? '' : ` at ${venue}`}.
              </Surface>
            ) : (
              <RefusalList refusals={refusals} />
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
