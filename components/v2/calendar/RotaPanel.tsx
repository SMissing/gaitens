import { isMaintenanceTeam } from '@/lib/v2/fixes'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { User, MaintenanceRotaShift } from '@/types/database'
import { createServerClient } from '@/lib/db'
import { cn } from '@/lib/utils'
import { addDays, daysBetween, fromKey } from '@/lib/v2/time-off'
import { Avatar, Surface } from '@/components/v2/ui/primitives'

function mondayOf(key: string) {
  const dow = (fromKey(key).getDay() + 6) % 7
  return addDays(key, -dow)
}

function hm(t: string | null) {
  return t ? t.slice(0, 5) : null
}

function hours(start: string | null, end: string | null) {
  if (!start || !end) return null
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  let mins = eh * 60 + em - (sh * 60 + sm)
  if (mins <= 0) mins += 24 * 60 // runs past midnight
  const h = mins / 60
  return `${Number.isInteger(h) ? h : h.toFixed(1)}h`
}

/**
 * Figma: Calendar · Rota (66:669) and the desktop "Your rota" column (113:2213). Week strip, then
 * your shifts on the chosen day with who else is on. Only the maintenance rota is stored today.
 * `basePath` is the page the day links go back to (it reads `?day=`).
 */
export async function RotaPanel({ user, day, basePath }: { user: User; day: string; basePath: string }) {
  const week = daysBetween(mondayOf(day), addDays(mondayOf(day), 6))
  const supabase = createServerClient()

  // Who else is on: maintenance team and managers only. V1 only ever showed staff their own shifts.
  const canSeeTeam = isMaintenanceTeam(user) || user.role === 'manager' || user.role === 'admin'

  const [{ data: mine }, { data: dayRows }] = await Promise.all([
    supabase
      .from('maintenance_rota')
      .select('*')
      .eq('userId', user.id)
      .gte('date', week[0])
      .lte('date', week[6])
      .order('startTime', { ascending: true, nullsFirst: true }),
    canSeeTeam
      ? supabase.from('maintenance_rota').select('userId, startTime, endTime, users:userId(id, name)').eq('date', day)
      : Promise.resolve({ data: [] as { userId: string; startTime: string | null; endTime: string | null; users: { id: string; name: string } | null }[] }),
  ])

  const myShifts = (mine ?? []) as MaintenanceRotaShift[]
  const onDays = new Set(myShifts.map(s => s.date))
  const shiftsToday = myShifts.filter(s => s.date === day)
  const others = (dayRows ?? [])
    .filter(r => r.userId !== user.id)
    .map(r => (Array.isArray(r.users) ? r.users[0] : r.users))
    .filter((u): u is { id: string; name: string } => Boolean(u))

  const href = (key: string) => `${basePath}?day=${key}`

  return (
    <div>
      <div className="flex items-center justify-between pb-3">
        <Link href={href(addDays(day, -7))} scroll={false} aria-label="Previous week" className="flex size-8 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg">
          <ArrowLeft className="size-4" />
        </Link>
        <span className="text-sm font-semibold text-gl-muted">
          {`${fromKey(week[0]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${fromKey(week[6]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
        </span>
        <Link href={href(addDays(day, 7))} scroll={false} aria-label="Next week" className="flex size-8 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg">
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <nav aria-label="Days" className="grid grid-cols-7 gap-1.5">
        {week.map(key => {
          const d = fromKey(key)
          const on = key === day
          return (
            <Link
              key={key}
              href={href(key)}
              scroll={false}
              aria-current={on ? 'date' : undefined}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-2xl border py-2 transition-colors',
                on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg hover:bg-gl-raised'
              )}
            >
              <span className={cn('font-display text-[11px] font-bold', on ? 'text-gl-ink/60' : 'text-gl-subtle')}>
                {d.toLocaleDateString('en-GB', { weekday: 'narrow' })}
              </span>
              <span className="font-display text-xl font-black leading-6">{d.getDate()}</span>
              <span className={cn('size-1 rounded-full', onDays.has(key) ? (on ? 'bg-gl-ink' : 'bg-gl-fg') : 'bg-transparent')} />
            </Link>
          )
        })}
      </nav>

      <h2 className="pb-2.5 pt-6 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">
        {fromKey(day).toLocaleDateString('en-GB', { weekday: 'long' })}
      </h2>

      {shiftsToday.length === 0 ? (
        <Surface className="px-4 py-5 text-[15px] text-gl-muted">
          {myShifts.length ? 'Nothing on this day.' : 'No shifts in the app this week. Staff rotas are still shared the usual way.'}
        </Surface>
      ) : (
        <div className="flex flex-col gap-2.5">
          {shiftsToday.map(shift => (
            <Surface key={shift.id} className="flex flex-col gap-3 rounded-[20px] p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-[28px] font-black leading-8 text-gl-fg">
                  {hm(shift.startTime) && hm(shift.endTime)
                    ? `${hm(shift.startTime)} – ${hm(shift.endTime)}`
                    : hm(shift.startTime) ?? 'All day'}
                </span>
                {hours(shift.startTime, shift.endTime) && (
                  <span className="text-sm text-gl-muted">{hours(shift.startTime, shift.endTime)}</span>
                )}
              </div>
              {shift.notes && <p className="text-[15px] text-gl-fg">{shift.notes}</p>}
              {others.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="flex -space-x-2">
                    {others.slice(0, 4).map(o => (
                      <Avatar key={o.id} name={o.name} className="size-7 text-[10px] ring-2 ring-gl-surface" />
                    ))}
                  </span>
                  <span className="truncate text-[13px] text-gl-muted">
                    On with you: {others.map(o => o.name.split(' ')[0]).join(', ')}
                  </span>
                </div>
              )}
            </Surface>
          ))}
        </div>
      )}
    </div>
  )
}
