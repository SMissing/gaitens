import { requireAuth } from '@/lib/auth'
import { groupCourses, nextModule } from '@/lib/v2/learn'
import { getBadges } from '@/lib/v2/badges-data'
import { getLearnStats, getTrainingModules } from '@/lib/v2/training-data'
import type { QuizQuestion } from '@/types/database'
import { LearnLayout } from '@/components/v2/learn/LearnLayout'
import { CoursePath, CurrentUnitCard } from '@/components/v2/learn/PathNodes'
import { PracticeCard } from '@/components/v2/learn/PracticeCard'
import { BadgeGrid } from '@/components/v2/learn/BadgeGrid'
import { BadgeTally, CourseRow, RefresherList, RequiredList, UnitsTally } from '@/components/v2/learn/CourseLists'
import { Column, Columns } from '@/components/v2/ui/Columns'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'

/** Figma: Learn · path (96:1960), and Desktop · Learn (113:2340) at lg. */
export default async function TrainingPage() {
  const user = await requireAuth()
  const [modules, { badges, earnedCount }] = await Promise.all([getTrainingModules(user), getBadges(user)])
  const { xp, streak } = await getLearnStats(user, modules)
  const courses = groupCourses(modules)
  const next = nextModule(courses)

  // Up to 10 questions from finished quizzes, shuffled by the date so they change daily (as V1)
  const seed = new Date().toDateString()
  const practice = modules
    .filter(m => m.completed && Array.isArray(m.quizQuestions))
    .flatMap(m => m.quizQuestions as QuizQuestion[])
    .sort((a, b) => (a.question + seed).localeCompare(b.question + seed))
    .slice(0, 10)

  // Where each course's units start in the whole path, so the zig-zag carries on between courses
  const starts = courses.map((_, i) => courses.slice(0, i).reduce((n, c) => n + c.modules.length, 0))

  // Finished units past their refresher date: required first, then the longest ago
  const refreshers = modules
    .filter(m => m.refresherDue)
    .sort((a, b) =>
      a.required !== b.required ? (a.required ? -1 : 1) : (a.completion?.completedAt ?? '').localeCompare(b.completion?.completedAt ?? '')
    )

  const path =
    modules.length === 0 ? (
      <Surface className="px-4 py-6 text-[15px] text-gl-muted">No training has been set up yet.</Surface>
    ) : (
      <div className="flex flex-col gap-2">
        {next ? (
          <CurrentUnitCard course={next.course} idx={next.idx} />
        ) : (
          <Surface className="border-gl-green/30 bg-gl-green/[0.08] px-4 py-4 text-[15px] font-semibold text-gl-green">
            All your training is done. Nice work.
          </Surface>
        )}
        {refreshers.length > 0 && (
          <section className="pt-4">
            <SectionLabel className="text-gl-amber" aside={refreshers.length > 3 ? `${refreshers.length} due` : undefined}>
              Time for a refresher
            </SectionLabel>
            <RefresherList modules={refreshers.slice(0, 3)} />
          </section>
        )}
        {courses.map((course, i) => (
          <CoursePath key={course.name} course={course} startIndex={starts[i]} />
        ))}
        {practice.length >= 3 && <PracticeCard questions={practice} xp={xp} />}
      </div>
    )

  const requiredLeft = modules.filter(m => m.required && !m.completed)
  const inProgress = courses.filter(c => c.done > 0 && !c.isComplete)

  const desktop = (
    <Columns>
      <Column className="gap-0">
        <SectionLabel className="text-gl-you">Your path</SectionLabel>
        {path}
      </Column>
      <Column className="gap-0">
        <SectionLabel className="text-gl-learn">Courses</SectionLabel>
        <UnitsTally done={modules.filter(m => m.completed).length} total={modules.length} />
        {requiredLeft.length > 0 && (
          <section className="pb-6">
            <SectionLabel className="text-gl-you">Due soon</SectionLabel>
            <RequiredList modules={requiredLeft.slice(0, 3)} />
          </section>
        )}
        {inProgress.length > 0 && (
          <section className="pb-6">
            <SectionLabel className="text-gl-learn" aside="All courses" asideHref="/training/courses">
              In progress
            </SectionLabel>
            <div className="flex flex-col gap-2.5">
              {inProgress.map(c => (
                <CourseRow key={c.name} course={c} />
              ))}
            </div>
          </section>
        )}
      </Column>
      <Column className="gap-0">
        <SectionLabel className="text-gl-manage" aside="See all" asideHref="/achievements">
          Badges
        </SectionLabel>
        <BadgeTally earned={earnedCount} total={badges.length} />
        {badges.length > 0 && <BadgeGrid badges={badges.slice(0, 9)} narrow />}
      </Column>
    </Columns>
  )

  return (
    <LearnLayout streak={streak} xp={xp} showTrainingChips desktop={desktop}>
      {path}
    </LearnLayout>
  )
}
