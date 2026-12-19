import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, Lock, Star } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { calculateCourseXP } from '@/lib/training-xp'
import { groupCourses, lessonPages, moduleVideos, unitState } from '@/lib/v2/learn'
import { getTrainingModules } from '@/lib/v2/training-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { CurrentUnitCard } from '@/components/v2/learn/PathNodes'

/** Figma: Learn · course (105:1729). Units in order; later ones unlock as you go. */
export default async function CoursePage({ params }: { params: { slug: string } }) {
  const user = await requireAuth()
  const courses = groupCourses(await getTrainingModules(user))
  const slug = encodeURIComponent(decodeURIComponent(params.slug).toLowerCase())
  const course = courses.find(c => c.slug === slug)
  if (!course) notFound()

  const minutes = course.modules.reduce((sum, m) => sum + (m.duration ?? 0), 0)
  const current = course.isComplete ? null : course.modules[course.nextIdx]

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="learn" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title={course.name} backHref="/training/courses" backLabel="All courses" accent="rgb(var(--rgb-spirits-cyan))" compact={course.name.length > 14}>
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">
            {[`${course.modules.length} units`, minutes ? `about ${minutes} min` : null].filter(Boolean).join('  ·  ')}
          </p>
        </SubPageHeader>

        <div className="stagger-in flex flex-col gap-4 px-4 pb-10 lg:px-8">
          {current && <CurrentUnitCard course={course} idx={course.nextIdx} />}

          <section>
            <h2 className="pb-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">Units</h2>
            <ol className="flex flex-col gap-2.5">
              {course.modules.map((m, i) => {
                const state = unitState(course, i)
                const pages = lessonPages(m.content).length + moduleVideos(m).length
                const quiz = (m.quizQuestions ?? []).length
                const meta = [
                  pages ? `${pages} ${pages === 1 ? 'page' : 'pages'}` : null,
                  quiz ? `${quiz} question quiz` : null,
                  m.required ? 'Required' : null,
                  state === 'done' ? 'done' : null,
                ].filter(Boolean)
                const row = (
                  <div
                    className={cn(
                      'flex items-center gap-3 rounded-[18px] border bg-gl-surface p-3.5 transition-colors',
                      state === 'current' ? 'border-2 border-gl-learn' : 'border-gl-hairline',
                      state === 'locked' && 'opacity-50',
                      state !== 'locked' && 'hover:border-white/15'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-full',
                        state === 'done' && 'bg-gl-green text-gl-ink',
                        state === 'current' && 'bg-gl-learn text-white',
                        (state === 'locked' || state === 'open') && 'bg-gl-raised text-gl-subtle'
                      )}
                    >
                      {state === 'done' ? <Check className="size-5" strokeWidth={2.6} /> : state === 'current' ? <Star className="size-5" /> : <Lock className="size-4" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-base font-semibold text-gl-fg">{`${i + 1}. ${m.title}`}</span>
                      <span className={cn('truncate text-xs', state === 'current' ? 'text-gl-learn' : 'text-gl-muted')}>
                        {meta.join('  ·  ')}
                      </span>
                    </span>
                    {state === 'done' && (
                      <span className="shrink-0 text-xs font-semibold text-gl-green">+{calculateCourseXP(m.duration)} XP</span>
                    )}
                  </div>
                )
                return (
                  <li key={m.id}>
                    {state === 'locked' ? row : <Link href={`/training/module/${m.id}`}>{row}</Link>}
                  </li>
                )
              })}
            </ol>
          </section>

          {current && (
            <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
              <Link
                href={`/training/module/${current.id}`}
                className="block rounded-[14px] bg-gl-yellow px-4 py-[15px] text-center text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95"
              >
                {`${course.done > 0 ? 'Continue' : 'Start'} unit ${course.nextIdx + 1}`}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
