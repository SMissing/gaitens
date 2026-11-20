import Link from 'next/link'
import { ChevronRight, RotateCcw, ShieldCheck } from 'lucide-react'
import type { LearnCourse, TrainingModule } from '@/lib/v2/learn'
import { IconTile, ProgressBar, Surface } from '@/components/v2/ui/primitives'

/** Big count over a progress bar (Figma: Learn · courses 104:1699, Badges 65:708). */
function Tally({ value, label, size }: { value: number; label: string; size: 'lg' | 'md' }) {
  return (
    <p className="flex items-end gap-2.5">
      <span className={size === 'lg' ? 'font-display text-[56px] font-black leading-[52px] text-gl-fg' : 'font-display text-[44px] font-black leading-[44px] text-gl-fg'}>
        {value}
      </span>
      <span className={size === 'lg' ? 'pb-1.5 text-base text-gl-muted' : 'pb-1 text-base text-gl-muted'}>{label}</span>
    </p>
  )
}

export function UnitsTally({ done, total }: { done: number; total: number }) {
  return (
    <section className="flex flex-col gap-3 pb-6">
      <Tally value={done} label={`of ${total} units done`} size="lg" />
      <ProgressBar percent={total ? (done / total) * 100 : 0} className="bg-gl-learn" />
    </section>
  )
}

export function BadgeTally({ earned, total }: { earned: number; total: number }) {
  return (
    <section className="flex flex-col gap-3 pb-5">
      <Tally value={earned} label={`of ${total} earned`} size="md" />
      <ProgressBar percent={total ? (earned / total) * 100 : 0} className="bg-gl-learn" />
    </section>
  )
}

export function CourseRow({ course }: { course: LearnCourse }) {
  const pct = (course.done / course.modules.length) * 100
  return (
    <Link href={`/training/course/${course.slug}`} className="block">
      <Surface className="flex items-center gap-3.5 p-3.5 transition-colors hover:border-white/15">
        <IconTile className={course.isComplete ? 'bg-gl-green/[0.16] text-gl-green' : 'bg-gl-learn/[0.16] text-gl-learn'}>
          <ShieldCheck />
        </IconTile>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate text-base font-semibold text-gl-fg">{course.name}</span>
          <span className="text-xs text-gl-muted">
            {course.isComplete ? `All ${course.modules.length} units done` : `Unit ${course.nextIdx + 1} of ${course.modules.length}`}
            {course.hasRequiredLeft && <span className="text-gl-you">{'  ·  Required'}</span>}
          </span>
          {!course.isComplete && <ProgressBar percent={pct} className="bg-gl-learn" />}
        </span>
        <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
      </Surface>
    </Link>
  )
}

/** Required units not done yet; the first gets the yellow Start. */
export function RequiredList({ modules }: { modules: TrainingModule[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {modules.map((m, i) => (
        <Link key={m.id} href={`/training/module/${m.id}`} className="block">
          <Surface className="flex items-center gap-3.5 p-3.5 transition-colors hover:border-white/15">
            <IconTile className="bg-gl-red/[0.16] text-gl-red">
              <ShieldCheck />
            </IconTile>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-base font-semibold text-gl-fg">{m.title}</span>
              <span className="truncate text-xs text-gl-muted">{[m.category, m.duration ? `${m.duration} min` : null].filter(Boolean).join('  ·  ')}</span>
            </span>
            <span
              className={
                i === 0
                  ? 'shrink-0 rounded-full bg-gl-yellow px-3.5 py-[7px] text-[13px] font-semibold text-gl-ink'
                  : 'shrink-0 rounded-full bg-gl-raised px-3.5 py-[7px] text-[13px] font-semibold text-gl-fg'
              }
            >
              Start
            </span>
          </Surface>
        </Link>
      ))}
    </div>
  )
}

/** Finished units due a refresher. They still count as done; this is only a nudge. */
export function RefresherList({ modules }: { modules: TrainingModule[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {modules.map(m => (
        <Link key={m.id} href={`/training/module/${m.id}`} className="block">
          <Surface className="flex items-center gap-3.5 p-3.5 transition-colors hover:border-white/15">
            <IconTile className="bg-gl-amber/[0.16] text-gl-amber">
              <RotateCcw />
            </IconTile>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-base font-semibold text-gl-fg">{m.title}</span>
              <span className="truncate text-xs text-gl-muted">
                {m.completion
                  ? `Done ${new Date(m.completion.completedAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}  ·  worth a refresher`
                  : 'Worth a refresher'}
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-gl-raised px-3.5 py-[7px] text-[13px] font-semibold text-gl-fg">Refresh</span>
          </Surface>
        </Link>
      ))}
    </div>
  )
}
