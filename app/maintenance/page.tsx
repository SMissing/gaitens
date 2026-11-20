import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CalendarDays, ChevronRight } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { canWorkFixes } from '@/lib/v2/fixes'
import { ROLE_LABEL } from '@/lib/v2/format'
import { getMyShifts, getTodaysJobs, getUpcomingRota } from '@/lib/v2/maintenance-data'
import { getWeeklyJobs } from '@/lib/v2/weekly-jobs-data'
import { isoWeekday, londonTodayKey } from '@/lib/v2/weekly-jobs'
import { WeeklyJobs } from '@/components/v2/maintenance/WeeklyJobs'
import { MaintenanceLayout } from '@/components/v2/maintenance/MaintenanceLayout'
import { ShiftCard } from '@/components/v2/maintenance/ShiftCard'
import { FixList } from '@/components/v2/fixes/FixList'
import { Avatar, IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { LogOutButton } from '@/components/v2/you/LogOutButton'

function shiftDay(date: string, today: string) {
  if (date === today) return 'Today'
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

function shiftTime(start: string | null, end: string | null) {
  const t = (v: string | null) => v?.slice(0, 5) ?? null
  if (t(start) && t(end)) return `${t(start)}–${t(end)}`
  return t(start) ? `From ${t(start)}` : 'All day'
}

/**
 * Figma: Maintenance · today (125:1641). Your shift, today's jobs, weekly jobs, then what needs
 * booking, your next rota shifts and (for maintenance-only accounts) your account.
 * Weekly jobs are the recurring checklist managers edit at /manage/maintenance-jobs.
 */
export default async function MaintenanceTodayPage() {
  const user = await requireAuth()
  if (!canWorkFixes(user)) redirect('/fix')
  const [{ openShift }, { jobs, open, openCount }, weekly, upcoming] = await Promise.all([
    getMyShifts(user, 1),
    getTodaysJobs(),
    getWeeklyJobs(),
    getUpcomingRota(user),
  ])
  const done = jobs.filter(j => j.status === 'done').length
  const maintenanceOnly = user.role === 'maintenance'
  const today = new Date().toISOString().split('T')[0]

  return (
    <MaintenanceLayout openRequests={openCount} showBack={!maintenanceOnly}>
      <div className="flex flex-col gap-6">
        <ShiftCard shift={openShift} />

        <section>
          <SectionLabel className="text-gl-learn" aside={jobs.length ? `${done} of ${jobs.length} done` : undefined}>
            Today&apos;s jobs
          </SectionLabel>
          <FixList fixes={jobs} canWork empty="Nothing booked in for today." />
        </section>

        <WeeklyJobs jobs={weekly.jobs} todayWeekday={isoWeekday(londonTodayKey())} canEdit={user.role === 'manager' || user.role === 'admin'} />

        {open.length > 0 && (
          <section>
            <SectionLabel className="text-gl-amber" aside={open.length > 3 ? `All ${open.length}` : undefined} asideHref="/maintenance/requests">
              Needs booking
            </SectionLabel>
            <FixList fixes={open.slice(0, 3)} canWork empty="" />
          </section>
        )}

        <section>
          <SectionLabel className="text-gl-manage" aside="Full rota" asideHref="/maintenance/rota">
            Your rota
          </SectionLabel>
          {upcoming.length === 0 ? (
            <Surface className="px-4 py-5 text-[15px] text-gl-muted">No shifts on the rota yet.</Surface>
          ) : (
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {upcoming.map(s => (
                  <li key={s.id}>
                    <Link href={`/maintenance/rota?day=${s.date}`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
                      <IconTile className="bg-gl-manage/[0.16] text-[#B58CFF]">
                        <CalendarDays />
                      </IconTile>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[15px] font-semibold text-gl-fg">{shiftDay(s.date, today)}</span>
                        <span className="truncate text-[13px] text-gl-muted">
                          {[shiftTime(s.startTime, s.endTime), s.notes].filter(Boolean).join('  ·  ')}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Surface>
          )}
        </section>

        {maintenanceOnly && (
          <section>
            <SectionLabel className="text-gl-you">Your account</SectionLabel>
            <Surface className="flex flex-col gap-3.5 p-4">
              <span className="flex items-center gap-3">
                <Avatar name={user.name} className="size-11 text-sm" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-base font-semibold text-gl-fg">{user.name}</span>
                  <span className="truncate text-[13px] text-gl-muted">{ROLE_LABEL[user.role] ?? 'Maintenance'}</span>
                </span>
              </span>
              <LogOutButton />
            </Surface>
          </section>
        )}
      </div>
    </MaintenanceLayout>
  )
}
