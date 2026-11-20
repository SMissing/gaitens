import Link from 'next/link'
import { BookOpen, Check, Lock, RotateCcw, Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { unitState, type LearnCourse } from '@/lib/v2/learn'

/** Zig-zag offsets for the path (Figma: Learn · path nodes swing left and right). */
const OFFSETS = [0, 70, 0, -70]

/** Figma: "current unit" card (96:1960). Cyan, op-art rings, book icon. */
export function CurrentUnitCard({ course, idx }: { course: LearnCourse; idx: number }) {
  const m = course.modules[idx]
  const pct = (course.done / course.modules.length) * 100
  return (
    <Link
      href={`/training/module/${m.id}`}
      className="relative block overflow-hidden rounded-[20px] bg-gl-learn px-[18px] py-4 text-gl-ink transition-[filter] hover:brightness-105"
    >
      <span
        aria-hidden
        className="absolute -right-10 top-1/2 size-[220px] -translate-y-1/2 rounded-full opacity-40"
        style={{ backgroundImage: 'repeating-radial-gradient(circle, transparent 0 8px, rgb(255 255 255 / 0.85) 8px 10px)' }}
      />
      <span className="absolute right-5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-gl-learn">
        <BookOpen className="size-6" strokeWidth={2.2} />
      </span>
      <p className="relative font-display text-xs font-bold uppercase tracking-[0.1em] text-gl-ink/70">
        {`Unit ${idx + 1}  ·  ${course.name}`}
      </p>
      <p className="relative max-w-[70%] truncate text-2xl font-bold tracking-[-0.02em]">{m.title}</p>
      <span className="relative mt-2 block h-1.5 w-[60%] overflow-hidden rounded-full bg-gl-ink/20">
        <span className="block h-full rounded-full bg-gl-ink" style={{ width: `${pct}%` }} />
      </span>
    </Link>
  )
}

/** One course on the path: a heading, then its units as round nodes. */
export function CoursePath({ course, startIndex }: { course: LearnCourse; startIndex: number }) {
  return (
    <section className="flex flex-col items-center gap-5 py-4">
      <Link
        href={`/training/course/${course.slug}`}
        className="flex w-full items-center gap-3 rounded-2xl border border-gl-hairline bg-gl-surface px-4 py-3 hover:bg-gl-raised"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-display text-lg font-black uppercase text-gl-fg">{course.name}</span>
          <span className="text-xs text-gl-muted">
            {course.done} of {course.modules.length} done
            {course.hasRequiredLeft && <span className="text-gl-you">{'  ·  Required'}</span>}
          </span>
        </span>
        <span className="text-xs font-semibold text-gl-muted">See all</span>
      </Link>

      {course.modules.map((m, i) => {
        const state = unitState(course, i)
        const offset = OFFSETS[(startIndex + i) % OFFSETS.length]
        const node = (
          <span
            className={cn(
              'relative flex size-[72px] items-center justify-center rounded-full',
              state === 'done' && 'bg-gl-yellow text-gl-ink shadow-[0_6px_0_#B8AE00]',
              state === 'current' && 'bg-gl-learn text-white shadow-[0_6px_0_#0079A8] ring-[6px] ring-gl-learn/25 ring-offset-4 ring-offset-gl-ink',
              (state === 'locked' || state === 'open') && 'bg-gl-raised text-gl-subtle shadow-[0_6px_0_#151515]'
            )}
          >
            {state === 'done' && m.refresherDue && (
              <span className="absolute -right-0.5 -top-0.5 flex size-6 items-center justify-center rounded-full border-2 border-gl-ink bg-gl-amber text-gl-ink">
                <RotateCcw className="size-3.5" strokeWidth={2.8} />
              </span>
            )}
            {state === 'done' ? (
              <Check className="size-7" strokeWidth={2.6} />
            ) : state === 'current' ? (
              <Star className="size-8" strokeWidth={2.2} />
            ) : (
              <Lock className="size-6" />
            )}
          </span>
        )
        return (
          <div key={m.id} className="relative flex items-center" style={{ transform: `translateX(${offset}px)` }}>
            {state === 'locked' ? (
              <span aria-label={`${m.title}, locked`} title="Finish the unit before to unlock">
                {node}
              </span>
            ) : (
              <Link href={`/training/module/${m.id}`} aria-label={`${m.title}${state === 'done' ? (m.refresherDue ? ', done, refresher due' : ', done') : ''}`}>
                {node}
              </Link>
            )}
            {state === 'current' && (
              <Link
                href={`/training/module/${m.id}`}
                className="absolute left-[calc(100%+18px)] whitespace-nowrap rounded-xl bg-gl-fg px-3.5 py-2 font-display text-sm font-bold uppercase tracking-[0.08em] text-gl-ink"
              >
                Start
              </Link>
            )}
          </div>
        )
      })}
    </section>
  )
}
