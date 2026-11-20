/** Learn tab grouping (client-safe). A design "course" is a category; a "unit" is a module. */
import type { TrainingCourse } from '@/types/database'

export interface TrainingModule extends TrainingCourse {
  completed: boolean
  required: boolean
  completion: { completedAt: string; expiresAt: string | null } | null
  /** Finished, but long enough ago that a refresher is suggested. It still counts as done. */
  refresherDue: boolean
}

export interface LearnCourse {
  name: string
  slug: string
  modules: TrainingModule[]
  done: number
  hasRequiredLeft: boolean
  isComplete: boolean
  /** Index of the first unfinished module; later ones are locked until it's done */
  nextIdx: number
}

export function categorySlug(name: string) {
  return encodeURIComponent(name.toLowerCase())
}

/**
 * Same ordering as the V1 training path: inside a course required first then oldest;
 * courses with required work left first, then unfinished, then A–Z.
 */
export function groupCourses(modules: TrainingModule[]): LearnCourse[] {
  const map = new Map<string, TrainingModule[]>()
  for (const m of modules) {
    const name = m.category?.trim() || 'General'
    map.set(name, [...(map.get(name) ?? []), m])
  }
  const courses = Array.from(map.entries()).map(([name, list]) => {
    const sorted = [...list].sort((a, b) =>
      a.required !== b.required ? (a.required ? -1 : 1) : a.createdAt.localeCompare(b.createdAt)
    )
    const done = sorted.filter(m => m.completed).length
    return {
      name,
      slug: categorySlug(name),
      modules: sorted,
      done,
      hasRequiredLeft: sorted.some(m => m.required && !m.completed),
      isComplete: done === sorted.length,
      nextIdx: sorted.findIndex(m => !m.completed),
    }
  })
  return courses.sort((a, b) => {
    if (a.hasRequiredLeft !== b.hasRequiredLeft) return a.hasRequiredLeft ? -1 : 1
    if (a.isComplete !== b.isComplete) return a.isComplete ? 1 : -1
    return a.name.localeCompare(b.name)
  })
}

export type UnitState = 'done' | 'current' | 'open' | 'locked'

export function unitState(course: LearnCourse, idx: number): UnitState {
  const m = course.modules[idx]
  if (m.completed) return 'done'
  if (idx === course.nextIdx) return 'current'
  return idx > course.nextIdx ? 'locked' : 'open'
}

/** The module to do next: first unfinished in the first unfinished course. */
export function nextModule(courses: LearnCourse[]) {
  const course = courses.find(c => !c.isComplete)
  return course ? { course, module: course.modules[course.nextIdx], idx: course.nextIdx } : null
}

/** "Video", "3 pages", "quiz" bits for a module. */
export function lessonPages(html: string | null | undefined): string[] {
  if (!html?.trim()) return []
  const parts = html.split(/(?=<h[23][\s>])/i)
  const pages = parts.filter(p => p.replace(/<[^>]+>/g, '').trim().length > 5)
  return pages.length ? pages : [html]
}
