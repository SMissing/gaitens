import { requireAuth } from '@/lib/auth'
import { groupCourses } from '@/lib/v2/learn'
import { getLearnStats, getTrainingModules } from '@/lib/v2/training-data'
import { LearnLayout } from '@/components/v2/learn/LearnLayout'
import { CourseRow, RequiredList, UnitsTally } from '@/components/v2/learn/CourseLists'
import { SectionLabel } from '@/components/v2/ui/primitives'

/** Figma: Learn · courses (104:1699). */
export default async function CoursesPage() {
  const user = await requireAuth()
  const modules = await getTrainingModules(user)
  const { xp, streak } = await getLearnStats(user, modules)
  const courses = groupCourses(modules)
  const done = modules.filter(m => m.completed).length
  const requiredLeft = modules.filter(m => m.required && !m.completed)

  const sections = [
    { label: 'In progress', className: 'text-gl-learn', list: courses.filter(c => c.done > 0 && !c.isComplete) },
    { label: 'Not started', className: 'text-gl-amber', list: courses.filter(c => c.done === 0 && !c.isComplete) },
    { label: 'Done', className: 'text-gl-manage', list: courses.filter(c => c.isComplete) },
  ]

  return (
    <LearnLayout streak={streak} xp={xp} showTrainingChips>
      <UnitsTally done={done} total={modules.length} />

      {requiredLeft.length > 0 && (
        <section className="pb-6">
          <SectionLabel className="text-gl-you">Required</SectionLabel>
          <RequiredList modules={requiredLeft} />
        </section>
      )}

      {sections.map(
        s =>
          s.list.length > 0 && (
            <section key={s.label} className="pb-6">
              <SectionLabel className={s.className}>{s.label}</SectionLabel>
              <div className="flex flex-col gap-2.5">
                {s.list.map(c => (
                  <CourseRow key={c.name} course={c} />
                ))}
              </div>
            </section>
          )
      )}
    </LearnLayout>
  )
}
