import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { cn } from '@/lib/utils'
import { formatMs, shiftWorkedMs } from '@/lib/maintenance-hours'
import { addDays, fromKey, todayKey, toKey } from '@/lib/v2/time-off'
import type { MaintenanceShift } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { ShiftLog } from '@/components/v2/maintenance/ShiftLog'
import { ReportSheet } from '@/components/v2/maintenance/ReportSheet'
import { Avatar, SectionLabel, Surface } from '@/components/v2/ui/primitives'

const KEY = /^\d{4}-\d{2}-\d{2}$/

/** Monday of the week containing `key` */
function mondayOf(key: string) {
  const d = fromKey(key)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return toKey(d)
}

const short = (key: string) => fromKey(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

function href(week: string, day?: string) {
  return `/manage/maintenance-log?week=${week}${day ? `&day=${day}` : ''}`
}

/**
 * Manage · Maintenance log (V1 /manager/maintenance): who clocked in, week by week.
 * Step back through any week; each person's hours for the week, then every shift
 * (tap one to read their notes or correct the times). Pick a day to narrow it down.
 */
export default async function MaintenanceLogPage({ searchParams }: { searchParams: { week?: string; day?: string } }) {
  await requireManager()
  const today = todayKey()
  const thisWeek = mondayOf(today)
  const day = KEY.test(searchParams.day ?? '') ? searchParams.day! : null
  const requested = KEY.test(searchParams.week ?? '') ? mondayOf(searchParams.week!) : day ? mondayOf(day) : thisWeek
  const week = requested > thisWeek ? thisWeek : requested
  const weekEnd = addDays(week, 6)
  const selectedDay = day && day >= week && day <= weekEnd ? day : null

  const supabase = createServerClient()
  const select = '*, breaks:maintenance_breaks (*), user:userId (id, name, role)'
  const [{ data }, { data: openData }] = await Promise.all([
    supabase
      .from('maintenance_shifts')
      .select(select)
      .gte('clockInAt', `${week}T00:00:00.000Z`)
      .lte('clockInAt', `${weekEnd}T23:59:59.999Z`)
      .order('clockInAt'),
    // Everyone still clocked in, whichever day they started, so a forgotten shift can be closed
    supabase.from('maintenance_shifts').select(select).eq('status', 'open').order('clockInAt'),
  ])
  const weekShifts = (data ?? []) as MaintenanceShift[]
  const stillIn = (openData ?? []) as MaintenanceShift[]
  const shown = selectedDay ? weekShifts.filter(s => s.clockInAt.startsWith(selectedDay)) : weekShifts

  // Hours per person for what's shown. Open shifts count up to now, so a forgotten one stands out.
  const people = new Map<string, { id: string; name: string; ms: number; shifts: number; open: boolean }>()
  for (const s of shown) {
    const p = people.get(s.userId) ?? { id: s.userId, name: s.user?.name ?? 'Unknown', ms: 0, shifts: 0, open: false }
    p.ms += shiftWorkedMs(s)
    p.shifts += 1
    p.open ||= s.status === 'open'
    people.set(s.userId, p)
  }
  const totals = Array.from(people.values()).sort((a, b) => b.ms - a.ms)
  const totalMs = totals.reduce((n, p) => n + p.ms, 0)

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const weekLabel = week === thisWeek ? 'This week' : addDays(week, 7) === thisWeek ? 'Last week' : `Week of ${short(week)}`

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Maintenance log" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-aurora))" compact>
          <div className="flex items-center gap-2 px-4 pb-3 lg:px-8">
            <Link
              href={href(addDays(week, -7))}
              scroll={false}
              aria-label="Previous week"
              className="flex size-10 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <Link href={href(week)} scroll={false} className="flex flex-1 flex-col items-center">
              <span className="font-display text-base font-black text-gl-fg">{weekLabel}</span>
              <span className="text-xs text-gl-muted">{`${short(week)} – ${short(weekEnd)}`}</span>
            </Link>
            {week < thisWeek ? (
              <Link
                href={href(addDays(week, 7))}
                scroll={false}
                aria-label="Next week"
                className="flex size-10 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg"
              >
                <ChevronRight className="size-5" />
              </Link>
            ) : (
              <span className="size-10" aria-hidden />
            )}
          </div>
          <nav className="grid grid-cols-7 gap-1.5 px-4 pb-[18px] lg:px-8">
            {days.map(k => {
              const d = fromKey(k)
              const on = k === selectedDay
              const worked = weekShifts.some(s => s.clockInAt.startsWith(k))
              return (
                <Link
                  key={k}
                  // Tapping the selected day again goes back to the whole week
                  href={on ? href(week) : href(week, k)}
                  scroll={false}
                  aria-current={on ? 'date' : undefined}
                  className={cn(
                    'flex flex-col items-center rounded-2xl border py-2',
                    on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg',
                    k > today && 'opacity-40'
                  )}
                >
                  <span className="font-display text-[11px] font-bold opacity-60">{d.toLocaleDateString('en-GB', { weekday: 'narrow' })}</span>
                  <span className="font-display text-lg font-black">{d.getDate()}</span>
                  <span className={cn('mt-0.5 size-1 rounded-full', worked ? (on ? 'bg-gl-ink' : 'bg-gl-green') : 'bg-transparent')} />
                </Link>
              )
            })}
          </nav>
        </SubPageHeader>
        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          <ReportSheet />

          {stillIn.length > 0 && (
            <section>
              <SectionLabel className="text-gl-green">Still clocked in</SectionLabel>
              <ShiftLog shifts={stillIn} showDate />
            </section>
          )}

          <section>
            <SectionLabel className="text-gl-learn" aside={totals.length ? `${formatMs(totalMs)} in all` : undefined}>
              {selectedDay ? fromKey(selectedDay).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) : 'Hours this week'}
            </SectionLabel>
            {totals.length === 0 ? (
              <Surface className="px-4 py-5 text-[15px] text-gl-muted">{selectedDay ? 'No one clocked in this day.' : 'No one clocked in this week.'}</Surface>
            ) : (
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {totals.map(p => (
                    <li key={p.id} className="flex items-center gap-3 px-3.5 py-3">
                      <Avatar name={p.name} className="size-9 text-xs" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[15px] font-semibold text-gl-fg">{p.name}</span>
                        <span className="text-xs text-gl-muted">
                          {p.shifts} {p.shifts === 1 ? 'shift' : 'shifts'}
                          {p.open ? '  ·  includes an open shift' : ''}
                        </span>
                      </span>
                      <span className="font-display text-lg font-black text-gl-fg">{formatMs(p.ms)}</span>
                    </li>
                  ))}
                </ul>
              </Surface>
            )}
          </section>

          {shown.length > 0 && (
            <section>
              <SectionLabel className="text-gl-learn">Shifts</SectionLabel>
              <ShiftLog shifts={shown} showDate={!selectedDay} />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
