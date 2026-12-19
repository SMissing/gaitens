import Link from 'next/link'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { getCompletions, isRefresherDue, latestCompletions } from '@/lib/v2/training-completions'
import { trainingCourseAvailableToUser } from '@/lib/brick-breaker-training-quiz'
import { cn } from '@/lib/utils'
import type { TrainingCourse, UserRole } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Avatar, ProgressBar, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { NudgeButton } from '@/components/v2/manage/NudgeButton'

type Person = { id: string; name: string; site: string | null; role: UserRole; createdAt: string }

/** Figma: Manage · Team training (66:899). Same "who can see what" rule as staff-progress. */
export default async function TeamTrainingPage({ searchParams }: { searchParams: { module?: string } }) {
  await requireManager()
  const supabase = createServerClient()
  const [{ data: people }, { data: courses }, completions] = await Promise.all([
    supabase.from('users').select('id, name, site, role, createdAt').eq('active', true).in('role', ['staff', 'manager', 'admin']),
    supabase.from('training_courses').select('id, title, site, requiredScope, category').eq('active', true).order('title'),
    // Completions never lapse: finished stays finished, an old one is just due a refresher
    getCompletions(),
  ])

  const staff = (people ?? []) as Person[]
  const mods = (courses ?? []) as (Pick<TrainingCourse, 'id' | 'title' | 'site' | 'requiredScope' | 'category'>)[]
  const latest = latestCompletions(completions)
  const done = new Set(latest.keys())
  const isRequired = (p: Person, m: (typeof mods)[number]) =>
    m.requiredScope === 'all' || (m.requiredScope === 'site' && m.site === p.site)

  const rows = mods.map(m => {
    const who = staff.filter(p => trainingCourseAvailableToUser(p.role, p.site, m))
    const finished = who.filter(p => done.has(`${p.id}:${m.id}`))
    const missingRequired = who.filter(p => isRequired(p, m) && !done.has(`${p.id}:${m.id}`))
    const refreshers = finished.filter(p => isRefresherDue(latest.get(`${p.id}:${m.id}`)?.expiresAt)).length
    const completedBy = finished
      .map(p => {
        const c = latest.get(`${p.id}:${m.id}`)!
        return { ...p, completedAt: c.completedAt, refresherDue: isRefresherDue(c.expiresAt) }
      })
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    return { ...m, total: who.length, finished: finished.length, missingRequired, refreshers, completedBy }
  })

  // Flip the module view round: each active person with required modules still to do, most behind first
  const behind = staff
    .map(p => ({ ...p, todo: rows.filter(r => r.missingRequired.some(x => x.id === p.id)).map(r => r.title) }))
    .filter(p => p.todo.length > 0)
    .sort((a, b) => b.todo.length - a.todo.length || a.name.localeCompare(b.name))

  const totals = rows.reduce((t, r) => ({ total: t.total + r.total, finished: t.finished + r.finished }), { total: 0, finished: 0 })
  const overdue = rows.reduce((n, r) => n + r.missingRequired.length, 0)
  const monthAgo = Date.now() - 30 * 86_400_000
  const newStarters = staff.filter(p => Date.parse(p.createdAt) >= monthAgo).length
  const selected = rows.find(r => r.id === searchParams.module) ?? rows.filter(r => r.missingRequired.length).sort((a, b) => b.missingRequired.length - a.missingRequired.length)[0]
  const sorted = [...rows].sort((a, b) => (a.total ? a.finished / a.total : 1) - (b.total ? b.finished / b.total : 1))

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="learn" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Team training" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-violet))" compact>
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">Everyone across all venues.</p>
        </SubPageHeader>
        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { v: `${totals.total ? Math.round((totals.finished / totals.total) * 100) : 0}%`, l: 'complete', c: 'text-gl-fg' },
              { v: String(overdue), l: 'required not done', c: overdue ? 'text-gl-amber' : 'text-gl-fg' },
              { v: String(newStarters), l: 'new this month', c: 'text-gl-fg' },
            ].map(s => (
              <Surface key={s.l} className="flex flex-col gap-0.5 p-3.5">
                <span className={cn('font-display text-[32px] font-black leading-9', s.c)}>{s.v}</span>
                <span className="text-xs text-gl-muted">{s.l}</span>
              </Surface>
            ))}
          </div>

          <section>
            <SectionLabel className="text-gl-amber" aside={behind.length ? `${behind.length}` : undefined}>
              Not done their training
            </SectionLabel>
            {behind.length === 0 ? (
              <Surface className="px-4 py-5 text-[15px] text-gl-muted">Everyone is up to date on their required training.</Surface>
            ) : (
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {behind.map(p => (
                    <li key={p.id} className="flex items-center gap-3 px-3.5 py-3">
                      <Avatar name={p.name} className="size-9 text-xs" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex items-center gap-2">
                          <Link href={`/manage/training/staff/${p.id}`} className="truncate text-[15px] font-semibold text-gl-fg hover:underline">{p.name}</Link>
                          <span className="shrink-0 rounded-full bg-gl-amber/[0.16] px-2 py-0.5 text-[11px] font-semibold text-gl-amber">{p.todo.length} to do</span>
                        </span>
                        <span className="truncate text-xs text-gl-muted" title={p.todo.join(', ')}>
                          {`${p.site ?? 'No venue'}  ·  ${p.todo.join(', ')}`}
                        </span>
                      </span>
                      <NudgeButton userId={p.id} outstanding={p.todo.length} />
                    </li>
                  ))}
                </ul>
              </Surface>
            )}
          </section>

          <section>
            <SectionLabel className="text-gl-you">Modules</SectionLabel>
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {sorted.map(r => {
                  const pct = r.total ? Math.round((r.finished / r.total) * 100) : 0
                  return (
                    <li key={r.id}>
                      <Link href={`/manage/training?module=${r.id}`} scroll={false} className={cn('flex flex-col gap-2 px-3.5 py-3 hover:bg-white/[0.03]', selected?.id === r.id && 'bg-white/[0.04]')}>
                        <span className="flex items-center gap-2">
                          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-gl-fg">{r.title}</span>
                          {r.missingRequired.length > 0 && (
                            <span className="shrink-0 rounded-full bg-gl-amber/[0.16] px-2 py-0.5 text-[11px] font-semibold text-gl-amber">{r.missingRequired.length} to do</span>
                          )}
                          {r.refreshers > 0 && (
                            <span className="shrink-0 rounded-full bg-gl-raised px-2 py-0.5 text-[11px] font-semibold text-gl-muted">{r.refreshers} refresher</span>
                          )}
                          <span className="shrink-0 text-sm text-gl-muted">{pct}%</span>
                        </span>
                        <ProgressBar percent={pct} className={pct >= 80 ? 'bg-gl-green' : pct >= 50 ? 'bg-gl-learn' : 'bg-gl-amber'} />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Surface>
          </section>

          {selected && (
            <section>
              <SectionLabel className="text-gl-learn">{`Still to do: ${selected.title}`}</SectionLabel>
              {selected.missingRequired.length === 0 ? (
                <Surface className="px-4 py-5 text-[15px] text-gl-muted">Everyone who needs it has done it.</Surface>
              ) : (
                <Surface>
                  <ul className="divide-y divide-gl-hairline">
                    {selected.missingRequired.map(p => (
                      <li key={p.id} className="flex items-center gap-3 px-3.5 py-3">
                        <Avatar name={p.name} className="size-9 text-xs" />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <Link href={`/manage/training/staff/${p.id}`} className="truncate text-[15px] font-semibold text-gl-fg hover:underline">{p.name}</Link>
                          <span className="truncate text-xs text-gl-muted">{p.site ?? 'No venue'}</span>
                        </span>
                        <NudgeButton userId={p.id} courseId={selected.id} />
                      </li>
                    ))}
                  </ul>
                </Surface>
              )}
            </section>
          )}

          {selected && selected.completedBy.length > 0 && (
            <section>
              <SectionLabel className="text-gl-green" aside={`${selected.completedBy.length}`}>
                Completed
              </SectionLabel>
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {selected.completedBy.map(p => (
                    <li key={p.id} className="flex items-center gap-3 px-3.5 py-3">
                      <Avatar name={p.name} className="size-9 text-xs" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <Link href={`/manage/training/staff/${p.id}`} className="truncate text-[15px] font-semibold text-gl-fg hover:underline">{p.name}</Link>
                        <span className="truncate text-xs text-gl-muted">
                          {`${p.site ?? 'No venue'}  ·  done ${new Date(p.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                        </span>
                      </span>
                      {p.refresherDue && (
                        <span className="shrink-0 rounded-full bg-gl-amber/[0.16] px-2 py-0.5 text-[11px] font-semibold text-gl-amber">Refresher due</span>
                      )}
                    </li>
                  ))}
                </ul>
              </Surface>
            </section>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link href="/manage/training/staff" className="rounded-[14px] bg-gl-fg px-4 py-[13px] text-center text-[15px] font-semibold text-gl-ink hover:bg-white/90">
              Staff training records
            </Link>
            <Link href="/manage/training-content" className="rounded-[14px] bg-gl-raised px-4 py-[13px] text-center text-[15px] font-semibold text-gl-fg hover:bg-white/15">
              Edit training content
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
