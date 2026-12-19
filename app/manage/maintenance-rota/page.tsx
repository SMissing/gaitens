import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { cn } from '@/lib/utils'
import { addDays, daysBetween, fromKey, todayKey } from '@/lib/v2/time-off'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { RotaEditor, type RotaEntry } from '@/components/v2/maintenance/RotaEditor'

/** Figma: Manage · Maintenance rota (75:1224). Admins only, like /api/maintenance/rota POST. */
export default async function MaintenanceRotaPage({ searchParams }: { searchParams: { day?: string } }) {
  await requireAdmin()
  const today = todayKey()
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day ?? '') ? searchParams.day! : today
  const monday = addDays(day, -((fromKey(day).getDay() + 6) % 7))
  const week = daysBetween(monday, addDays(monday, 6))
  const supabase = createServerClient()

  const [{ data: rows }, { data: people }] = await Promise.all([
    supabase
      .from('maintenance_rota')
      .select('id, date, startTime, endTime, notes, user:userId (name)')
      .gte('date', week[0])
      .lte('date', week[6])
      .order('startTime', { ascending: true, nullsFirst: true }),
    supabase.from('users').select('id, name').eq('active', true).order('name'),
  ])

  const all: RotaEntry[] = (rows ?? []).map(r => {
    const u = Array.isArray(r.user) ? r.user[0] : (r.user as { name: string } | null)
    return { id: r.id, date: r.date, startTime: r.startTime, endTime: r.endTime, notes: r.notes, userName: u?.name ?? 'Someone' }
  })
  const perDay = Object.fromEntries(week.map(k => [k, all.filter(e => e.date === k).length]))

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Maintenance rota" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-violet))" compact>
          <p className="-mt-3 px-5 pb-3 text-[15px] text-gl-muted lg:px-8">Put the maintenance team, or anyone helping out, onto jobs.</p>
          <div className="flex items-center justify-between px-4 pb-2 text-sm lg:px-8">
            <Link href={`/manage/maintenance-rota?day=${addDays(day, -7)}`} className="font-semibold text-gl-muted hover:text-gl-fg">← Last week</Link>
            <Link href={`/manage/maintenance-rota?day=${addDays(day, 7)}`} className="font-semibold text-gl-muted hover:text-gl-fg">Next week →</Link>
          </div>
          <nav className="grid grid-cols-7 gap-1.5 px-4 pb-[18px] lg:px-8">
            {week.map(k => {
              const d = fromKey(k)
              return (
                <Link
                  key={k}
                  href={`/manage/maintenance-rota?day=${k}`}
                  scroll={false}
                  className={cn('flex flex-col items-center rounded-2xl border py-2', k === day ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')}
                >
                  <span className="font-display text-[11px] font-bold opacity-60">{d.toLocaleDateString('en-GB', { weekday: 'narrow' })}</span>
                  <span className="font-display text-lg font-black">{d.getDate()}</span>
                  <span className="flex h-1.5 gap-0.5">
                    {Array.from({ length: Math.min(perDay[k], 3) }, (_, i) => (
                      <span key={i} className={cn('size-1 rounded-full', k === day ? 'bg-gl-ink' : 'bg-gl-amber')} />
                    ))}
                  </span>
                </Link>
              )
            })}
          </nav>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <h2 className="pb-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">
            {fromKey(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}
          </h2>
          <RotaEditor day={day} entries={all.filter(e => e.date === day)} people={people ?? []} />
        </div>
      </div>
    </div>
  )
}
