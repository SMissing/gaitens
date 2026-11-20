import Link from 'next/link'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { cn } from '@/lib/utils'
import { addDays, fromKey, todayKey } from '@/lib/v2/time-off'
import type { MaintenanceShift } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { ShiftLog } from '@/components/v2/maintenance/ShiftLog'

/** Manage · Maintenance log (V1 /manager/maintenance): who clocked in on a day. */
export default async function MaintenanceLogPage({ searchParams }: { searchParams: { day?: string } }) {
  await requireManager()
  const today = todayKey()
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day ?? '') ? searchParams.day! : today
  const { data } = await createServerClient()
    .from('maintenance_shifts')
    .select('*, breaks:maintenance_breaks (*), user:userId (id, name, role)')
    .gte('clockInAt', `${day}T00:00:00.000Z`)
    .lte('clockInAt', `${day}T23:59:59.999Z`)
    .order('clockInAt')

  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Maintenance log" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-aurora))" compact>
          <nav className="grid grid-cols-7 gap-1.5 px-4 pb-[18px] lg:px-8">
            {days.map(k => {
              const d = fromKey(k)
              return (
                <Link
                  key={k}
                  href={`/manage/maintenance-log?day=${k}`}
                  scroll={false}
                  className={cn('flex flex-col items-center rounded-2xl border py-2', k === day ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')}
                >
                  <span className="font-display text-[11px] font-bold opacity-60">{d.toLocaleDateString('en-GB', { weekday: 'narrow' })}</span>
                  <span className="font-display text-lg font-black">{d.getDate()}</span>
                </Link>
              )
            })}
          </nav>
        </SubPageHeader>
        <div className="px-4 pb-10 lg:px-8">
          <ShiftLog shifts={(data ?? []) as MaintenanceShift[]} />
        </div>
      </div>
    </div>
  )
}
