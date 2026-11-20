import { notFound, redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { groupCourses, unitState } from '@/lib/v2/learn'
import { getLearnStats, getTrainingModules } from '@/lib/v2/training-data'
import { LessonPlayer } from '@/components/v2/learn/LessonPlayer'

/** A single unit, full screen. Locked units send you back to their course. */
export default async function ModulePage({ params }: { params: { id: string } }) {
  const user = await requireAuth()
  const modules = await getTrainingModules(user)
  const courses = groupCourses(modules)
  const course = courses.find(c => c.modules.some(m => m.id === params.id))
  if (!course) notFound()

  const idx = course.modules.findIndex(m => m.id === params.id)
  if (unitState(course, idx) === 'locked') redirect(`/training/course/${course.slug}`)
  const { streak } = await getLearnStats(user, modules)

  return (
    <LessonPlayer
      module={course.modules[idx]}
      courseName={course.name}
      unitNumber={idx + 1}
      unitCount={course.modules.length}
      returnTo={`/training/course/${course.slug}`}
      streakStart={streak}
    />
  )
}
