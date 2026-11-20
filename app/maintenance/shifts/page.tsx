import { redirect } from 'next/navigation'
import { Camera } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { formatMs, shiftBreakMs, shiftWorkedMs } from '@/lib/maintenance-hours'
import { canWorkFixes } from '@/lib/v2/fixes'
import { getMyShifts, getTodaysJobs } from '@/lib/v2/maintenance-data'
import { MaintenanceLayout } from '@/components/v2/maintenance/MaintenanceLayout'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'

function mondayStart(now = new Date()) {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })

/** Figma: Maintenance · shifts (126:1625). This week's hours and your clock-ins. */
export default async function MaintenanceShiftsPage() {
  const user = await requireAuth()
  if (!canWorkFixes(user)) redirect('/fix')
  const [{ openShift, recent }, { openCount }] = await Promise.all([getMyShifts(user, 30), getTodaysJobs()])
  const shifts = [...(openShift ? [openShift] : []), ...recent]

  const weekStart = mondayStart()
  const thisWeek = shifts.filter(s => new Date(s.clockInAt) >= weekStart)
  const worked = thisWeek.reduce((n, s) => n + shiftWorkedMs(s), 0)
  const breaks = thisWeek.reduce((n, s) => n + shiftBreakMs(s), 0)
  const photos = thisWeek.reduce((n, s) => n + (s.photos?.length ?? 0), 0)
  const weekEnd = new Date(weekStart.getTime() + 6 * 86_400_000)
  const fmtDay = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

  return (
    <MaintenanceLayout openRequests={openCount} showBack={user.role !== 'maintenance'}>
      <div className="flex flex-col gap-6">
        <Surface className="flex flex-col gap-3 rounded-[22px] p-[18px]">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-green">This week</span>
            <span className="text-xs text-gl-muted">{`${fmtDay(weekStart)} – ${fmtDay(weekEnd)}`}</span>
          </div>
          <p className="flex items-end gap-2.5">
            <span className="font-display text-[52px] font-black leading-[50px] text-gl-fg">{(worked / 3_600_000).toFixed(1)}</span>
            <span className="pb-1.5 text-base text-gl-muted">hours worked</span>
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: String(thisWeek.length), l: 'shifts' },
              { v: formatMs(breaks), l: 'on breaks' },
              { v: String(photos), l: 'photos' },
            ].map(s => (
              <span key={s.l} className="flex flex-col">
                <span className="font-display text-xl font-black text-gl-fg">{s.v}</span>
                <span className="text-xs text-gl-muted">{s.l}</span>
              </span>
            ))}
          </div>
        </Surface>

        <section>
          <SectionLabel className="text-gl-learn">Clock-ins</SectionLabel>
          {shifts.length === 0 ? (
            <Surface className="px-4 py-5 text-[15px] text-gl-muted">No shifts yet.</Surface>
          ) : (
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {shifts.map(s => {
                  const d = new Date(s.clockInAt)
                  const open = s.status === 'open'
                  const br = shiftBreakMs(s)
                  return (
                    <li key={s.id} className="flex items-center gap-3.5 px-3.5 py-3">
                      <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-gl-hairline bg-gl-raised">
                        <span className="font-display text-[9px] font-bold uppercase tracking-[0.1em] text-gl-subtle">
                          {d.toLocaleDateString('en-GB', { weekday: 'short' })}
                        </span>
                        <span className="font-display text-xl font-black leading-6 text-gl-fg">{d.getDate()}</span>
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-base font-semibold text-gl-fg">{`${clock(s.clockInAt)} – ${s.clockOutAt ? clock(s.clockOutAt) : 'now'}`}</span>
                        <span className="flex items-center gap-1.5 truncate text-xs text-gl-muted">
                          {[`${formatMs(shiftWorkedMs(s))}${open ? ' so far' : ''}`, br ? `${formatMs(br)} break` : null].filter(Boolean).join('  ·  ')}
                          {s.photos?.length ? (
                            <>
                              <Camera className="size-3.5" /> {s.photos.length}
                            </>
                          ) : null}
                        </span>
                      </span>
                      {open && <span className="shrink-0 rounded-full bg-gl-green/[0.14] px-2.5 py-1 text-[11px] font-semibold text-gl-green">On shift</span>}
                    </li>
                  )
                })}
              </ul>
            </Surface>
          )}
        </section>
      </div>
    </MaintenanceLayout>
  )
}
