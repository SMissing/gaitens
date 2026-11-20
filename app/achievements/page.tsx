import { requireAuth } from '@/lib/auth'
import { getBadges } from '@/lib/v2/badges-data'
import { getLearnStats, getTrainingModules } from '@/lib/v2/training-data'
import { LearnLayout } from '@/components/v2/learn/LearnLayout'
import { BadgeGrid } from '@/components/v2/learn/BadgeGrid'
import { BadgeTally } from '@/components/v2/learn/CourseLists'
import { Surface } from '@/components/v2/ui/primitives'

/** Figma: Learn · Badges (65:708). Earned first; tap a badge for details or to request it. */
export default async function AchievementsPage() {
  const user = await requireAuth()
  const [{ badges, earnedCount }, modules] = await Promise.all([getBadges(user), getTrainingModules(user)])
  const { xp, streak } = await getLearnStats(user, modules)

  return (
    <LearnLayout streak={streak} xp={xp}>
      <BadgeTally earned={earnedCount} total={badges.length} />
      {badges.length === 0 ? <Surface className="px-4 py-5 text-[15px] text-gl-muted">No badges set up yet.</Surface> : <BadgeGrid badges={badges} />}
    </LearnLayout>
  )
}
