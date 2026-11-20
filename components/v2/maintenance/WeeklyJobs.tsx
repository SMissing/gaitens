'use client'

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { weeklyJobDue, weeklyJobMeta, type WeeklyJob } from '@/lib/v2/weekly-jobs'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'

/**
 * Figma: Maintenance · today (125:1641), "Weekly jobs". One list card, a tick circle per job,
 * and a chip when it's due today or overdue. Ticks reset every Monday.
 */
export function WeeklyJobs({ jobs, todayWeekday, canEdit }: { jobs: WeeklyJob[]; todayWeekday: number; canEdit: boolean }) {
  const router = useRouter()
  // Optimistic ticks: job id -> done
  const [pending, setPending] = useState<Record<string, boolean>>({})
  const [error, setError] = useState(false)

  const isDone = (j: WeeklyJob) => pending[j.id] ?? j.done
  const doneCount = jobs.filter(isDone).length

  async function toggle(job: WeeklyJob) {
    const next = !isDone(job)
    setPending(p => ({ ...p, [job.id]: next }))
    setError(false)
    const res = await fetch(`/api/maintenance/weekly-jobs/${job.id}/check`, { method: next ? 'POST' : 'DELETE' }).catch(() => null)
    if (!res?.ok) {
      setPending(p => ({ ...p, [job.id]: !next }))
      return setError(true)
    }
    router.refresh()
  }

  return (
    <section>
      <SectionLabel className="text-gl-you" aside={jobs.length ? `${doneCount} of ${jobs.length} done` : undefined}>
        Weekly jobs
      </SectionLabel>
      {jobs.length === 0 ? (
        <Surface className="px-4 py-5 text-[15px] text-gl-muted">
          No weekly jobs set up yet.
          {canEdit && (
            <>
              {' '}
              <Link href="/manage/maintenance-jobs" className="font-semibold text-gl-fg underline-offset-2 hover:underline">
                Add some
              </Link>
              .
            </>
          )}
        </Surface>
      ) : (
        <Surface>
          {jobs.map((job, i) => {
            const done = isDone(job)
            const due = weeklyJobDue({ weekday: job.weekday, done }, todayWeekday)
            return (
              <Fragment key={job.id}>
                {i > 0 && <div className="h-px bg-white/[0.06]" />}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  onClick={() => toggle(job)}
                  className="flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-white/[0.03]"
                >
                  {done ? (
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gl-green text-gl-ink">
                      <Check className="size-4" strokeWidth={3} />
                    </span>
                  ) : (
                    <span className="size-6 shrink-0 rounded-full border-2 border-white/35" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className={cn('truncate text-[15px] font-semibold', done ? 'text-gl-subtle' : 'text-gl-fg')}>{job.title}</span>
                    <span className="truncate text-[13px] text-gl-muted">
                      {done && job.doneByName ? `Done by ${job.doneByName.split(' ')[0]}` : weeklyJobMeta(job)}
                    </span>
                  </span>
                  {due && (
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-[9px] py-1 text-xs font-semibold',
                        due === 'today' ? 'bg-gl-amber/[0.16] text-gl-amber' : 'bg-gl-red/[0.16] text-gl-red'
                      )}
                    >
                      {due === 'today' ? 'Due today' : 'Overdue'}
                    </span>
                  )}
                </button>
              </Fragment>
            )
          })}
        </Surface>
      )}
      {error && <p className="pt-2 text-[13px] text-gl-red">That didn&apos;t save. Try again.</p>}
    </section>
  )
}
