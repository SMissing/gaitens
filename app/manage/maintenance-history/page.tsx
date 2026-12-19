/* eslint-disable @next/next/no-img-element -- completion photos are uploaded URLs */
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/db'
import { cn } from '@/lib/utils'
import { addDays, fromKey, todayKey } from '@/lib/v2/time-off'
import { WEEKDAYS, weekStartKey } from '@/lib/v2/weekly-jobs'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Avatar, SectionLabel, Surface } from '@/components/v2/ui/primitives'

const KEY = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f-]{36}$/i

type Named = { id: string; name: string } | { id: string; name: string }[] | null
const one = (u: Named) => (Array.isArray(u) ? u[0] : u) ?? null

interface RotaJob {
  id: string
  date: string
  startTime: string | null
  endTime: string | null
  notes: string | null
  status: string | null
  completionNotes: string | null
  completedAt: string | null
  photos: string[] | null
  user: Named
  completedBy: Named
}

interface WeeklyCheck {
  jobId: string
  weekStart: string
  doneAt: string
  doneBy: Named
  job: { title: string; venue: string | null; weekday: number } | { title: string; venue: string | null; weekday: number }[] | null
}

const ROTA_SELECT =
  'id, date, startTime, endTime, notes, status, completionNotes, completedAt, photos, user:userId (id, name), completedBy:completedById (id, name)'

const short = (key: string) => fromKey(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const longDay = (key: string) => fromKey(key).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
const time = (t: string | null) => (t ? t.slice(0, 5) : null)
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function href(p: { week?: string; person?: string }) {
  const q = new URLSearchParams()
  if (p.person) q.set('person', p.person)
  else if (p.week) q.set('week', p.week)
  const s = q.toString()
  return `/manage/maintenance-history${s ? `?${s}` : ''}`
}

/**
 * Manage · Job history: look back at what maintenance were sent to do.
 * Week by week (rota jobs and the weekly checklist), or one person's whole history.
 */
export default async function MaintenanceHistoryPage({ searchParams }: { searchParams: { week?: string; person?: string } }) {
  await requireManager()
  const today = todayKey()
  const thisWeek = weekStartKey(today)
  const personId = UUID.test(searchParams.person ?? '') ? searchParams.person! : null
  const requested = KEY.test(searchParams.week ?? '') ? weekStartKey(searchParams.week!) : thisWeek
  const week = requested > thisWeek ? thisWeek : requested
  const weekEnd = addDays(week, 6)

  const supabase = createServerClient()
  // Weekly job tables have RLS with no policies (scripts/81), so they need the service role
  const admin = createAdminClient()

  const [{ data: everyone }, { data: rotaData }, { data: jobsData }, { data: checksData }] = await Promise.all([
    // Everyone who's ever been put on the rota, for the person picker
    supabase.from('maintenance_rota').select('user:userId (id, name)').limit(2000),
    personId
      ? supabase.from('maintenance_rota').select(ROTA_SELECT).eq('userId', personId).order('date', { ascending: false }).order('startTime').limit(300)
      : supabase.from('maintenance_rota').select(ROTA_SELECT).gte('date', week).lte('date', weekEnd).order('date').order('startTime', { nullsFirst: true }),
    personId
      ? Promise.resolve({ data: [] })
      : admin.from('maintenance_weekly_jobs').select('id, title, venue, weekday, active, createdAt').order('weekday').order('title'),
    personId
      ? admin
          .from('maintenance_weekly_job_checks')
          .select('jobId, weekStart, doneAt, doneBy:doneBy (id, name), job:jobId (title, venue, weekday)')
          .eq('doneBy', personId)
          .order('doneAt', { ascending: false })
          .limit(300)
      : admin
          .from('maintenance_weekly_job_checks')
          .select('jobId, weekStart, doneAt, doneBy:doneBy (id, name), job:jobId (title, venue, weekday)')
          .eq('weekStart', week),
  ])

  const people = new Map<string, string>()
  for (const r of (everyone ?? []) as { user: Named }[]) {
    const u = one(r.user)
    if (u) people.set(u.id, u.name)
  }
  const roster = Array.from(people, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  const person = personId ? { id: personId, name: people.get(personId) ?? 'Someone' } : null

  const rota = (rotaData ?? []) as RotaJob[]
  const checks = (checksData ?? []) as WeeklyCheck[]
  const checkFor = new Map(checks.map(c => [c.jobId, c]))
  // The checklist as it stood that week: jobs that existed by then, plus any since switched off but ticked
  const weekly = ((jobsData ?? []) as { id: string; title: string; venue: string | null; weekday: number; active: boolean; createdAt: string }[])
    .filter(j => j.createdAt.slice(0, 10) <= weekEnd && (j.active || checkFor.has(j.id)))
    .map(j => ({ ...j, check: checkFor.get(j.id) ?? null }))

  const done = rota.filter(r => r.status === 'done').length
  const days = Array.from(new Set(rota.map(r => r.date)))
  const weekLabel = week === thisWeek ? 'This week' : addDays(week, 7) === thisWeek ? 'Last week' : `Week of ${short(week)}`

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Job history" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-aurora))" compact>
          <p className="-mt-3 px-5 pb-3 text-[15px] text-gl-muted lg:px-8">What maintenance were sent to do, and whether it got done.</p>
          {!person && (
            <div className="flex items-center gap-2 px-4 pb-3 lg:px-8">
              <Link href={href({ week: addDays(week, -7) })} scroll={false} aria-label="Previous week" className="flex size-10 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg">
                <ChevronLeft className="size-5" />
              </Link>
              <Link href={href({ week })} scroll={false} className="flex flex-1 flex-col items-center">
                <span className="font-display text-base font-black text-gl-fg">{weekLabel}</span>
                <span className="text-xs text-gl-muted">{`${short(week)} – ${short(weekEnd)}`}</span>
              </Link>
              {week < thisWeek ? (
                <Link href={href({ week: addDays(week, 7) })} scroll={false} aria-label="Next week" className="flex size-10 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg">
                  <ChevronRight className="size-5" />
                </Link>
              ) : (
                <span className="size-10" aria-hidden />
              )}
            </div>
          )}
          <nav className="flex gap-2 overflow-x-auto px-4 pb-[18px] lg:px-8" aria-label="Whose jobs">
            <Link
              href={href({ week: person ? undefined : week })}
              scroll={false}
              aria-current={!person ? 'page' : undefined}
              className={cn('shrink-0 rounded-full border px-3.5 py-2 text-sm font-semibold', !person ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')}
            >
              By week
            </Link>
            {roster.map(p => (
              <Link
                key={p.id}
                href={href({ person: p.id })}
                scroll={false}
                aria-current={person?.id === p.id ? 'page' : undefined}
                className={cn(
                  'shrink-0 rounded-full border px-3.5 py-2 text-sm font-semibold',
                  person?.id === p.id ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
                )}
              >
                {p.name}
              </Link>
            ))}
          </nav>
        </SubPageHeader>

        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          {person && (
            <div className="flex items-center gap-3">
              <Avatar name={person.name} className="size-11 text-sm" />
              <span className="flex flex-col">
                <span className="font-display text-lg font-black text-gl-fg">{person.name}</span>
                <span className="text-xs text-gl-muted">{`${rota.length} rota ${rota.length === 1 ? 'job' : 'jobs'}  ·  ${done} marked done  ·  ${checks.length} weekly ${checks.length === 1 ? 'tick' : 'ticks'}`}</span>
              </span>
            </div>
          )}

          <section>
            <SectionLabel className="text-gl-learn" aside={rota.length ? `${done} of ${rota.length} done` : undefined}>
              Rota jobs
            </SectionLabel>
            {rota.length === 0 ? (
              <Surface className="px-4 py-5 text-[15px] text-gl-muted">{person ? 'Never been put on the rota.' : 'No one was on the rota this week.'}</Surface>
            ) : (
              <div className="flex flex-col gap-4">
                {days.map(d => (
                  <div key={d} className="flex flex-col gap-1.5">
                    <h3 className="px-1 text-xs font-semibold text-gl-muted">{longDay(d)}{person && d.slice(0, 4) !== today.slice(0, 4) ? ` ${d.slice(0, 4)}` : ''}</h3>
                    <Surface>
                      <ul className="divide-y divide-gl-hairline">
                        {rota.filter(r => r.date === d).map(r => <RotaRow key={r.id} job={r} today={today} showPerson={!person} />)}
                      </ul>
                    </Surface>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionLabel className="text-gl-green" aside={!person && weekly.length ? `${weekly.filter(j => j.check).length} of ${weekly.length} done` : undefined}>
              {person ? 'Weekly jobs they ticked off' : 'Weekly jobs'}
            </SectionLabel>
            {person ? (
              checks.length === 0 ? (
                <Surface className="px-4 py-5 text-[15px] text-gl-muted">None ticked off yet.</Surface>
              ) : (
                <Surface>
                  <ul className="divide-y divide-gl-hairline">
                    {checks.map(c => {
                      const job = Array.isArray(c.job) ? c.job[0] : c.job
                      return (
                        <li key={`${c.jobId}:${c.weekStart}`} className="flex flex-col px-3.5 py-3">
                          <span className="text-[15px] font-semibold text-gl-fg">{job?.title ?? 'Deleted job'}</span>
                          <span className="text-xs text-gl-muted">{`${job?.venue ?? 'All venues'}  ·  week of ${short(c.weekStart)}  ·  ticked ${when(c.doneAt)}`}</span>
                        </li>
                      )
                    })}
                  </ul>
                </Surface>
              )
            ) : weekly.length === 0 ? (
              <Surface className="px-4 py-5 text-[15px] text-gl-muted">No weekly jobs set up that week.</Surface>
            ) : (
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {weekly.map(j => {
                    const by = one(j.check?.doneBy ?? null)
                    const missed = !j.check && (week < thisWeek || j.weekday < ((fromKey(today).getDay() + 6) % 7) + 1)
                    return (
                      <li key={j.id} className="flex items-center gap-3 px-3.5 py-3">
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[15px] font-semibold text-gl-fg">{j.title}</span>
                          <span className="truncate text-xs text-gl-muted">
                            {`${j.venue ?? 'All venues'}  ·  ${WEEKDAYS[j.weekday - 1]}`}
                            {j.check ? `  ·  ${by?.name ?? 'Someone'}, ${when(j.check.doneAt)}` : ''}
                          </span>
                        </span>
                        <Status tone={j.check ? 'done' : missed ? 'missed' : 'waiting'} />
                      </li>
                    )
                  })}
                </ul>
              </Surface>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function Status({ tone }: { tone: 'done' | 'missed' | 'waiting' }) {
  const label = { done: 'Done', missed: 'Not done', waiting: 'To do' }[tone]
  const cls = { done: 'bg-gl-green/[0.16] text-gl-green', missed: 'bg-gl-amber/[0.16] text-gl-amber', waiting: 'bg-gl-raised text-gl-muted' }[tone]
  return <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', cls)}>{label}</span>
}

function RotaRow({ job, today, showPerson }: { job: RotaJob; today: string; showPerson: boolean }) {
  const who = one(job.user)
  const doneBy = one(job.completedBy)
  const isDone = job.status === 'done'
  const hours = [time(job.startTime), time(job.endTime)].filter(Boolean).join('–')
  const photos = job.photos ?? []
  return (
    <li className="flex flex-col gap-2 px-3.5 py-3">
      <div className="flex items-start gap-3">
        {showPerson && <Avatar name={who?.name ?? '?'} className="size-9 text-xs" />}
        <span className="flex min-w-0 flex-1 flex-col">
          {showPerson && (
            <Link href={href({ person: who?.id })} className="truncate text-[15px] font-semibold text-gl-fg hover:underline">
              {who?.name ?? 'Someone'}
            </Link>
          )}
          <span className={cn('whitespace-pre-line text-gl-fg', showPerson ? 'text-sm' : 'text-[15px] font-semibold')}>{job.notes?.trim() || 'No job written down'}</span>
          {hours && <span className="text-xs text-gl-muted">{hours}</span>}
        </span>
        <Status tone={isDone ? 'done' : job.date < today ? 'missed' : 'waiting'} />
      </div>
      {(job.completionNotes || (isDone && job.completedAt)) && (
        <p className="rounded-xl bg-white/[0.04] px-3 py-2 text-[13px] text-gl-muted">
          {isDone && job.completedAt && (
            <span className="block text-xs text-gl-subtle">{`Done ${doneBy && doneBy.id !== who?.id ? `by ${doneBy.name} ` : ''}${when(job.completedAt)}`}</span>
          )}
          {job.completionNotes && <span className="whitespace-pre-line">{job.completionNotes}</span>}
        </p>
      )}
      {photos.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {photos.map(url => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="shrink-0">
              <img src={url} alt="Photo of the finished job" className="size-16 rounded-lg object-cover" />
            </a>
          ))}
        </div>
      )}
    </li>
  )
}
