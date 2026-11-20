import { createServerClient } from '@/lib/db'
import { calculateCourseXP } from '@/lib/training-xp'
import type { TrainingCourse, User } from '@/types/database'
import type { TrainingModule } from './learn'
import { getCompletions, isRefresherDue, latestCompletions } from './training-completions'

/** Visible modules with completion state. Same rules as GET /api/training. */
export async function getTrainingModules(user: User): Promise<TrainingModule[]> {
  let query = createServerClient()
    .from('training_courses')
    .select('*')
    .eq('active', true)
    .order('createdAt', { ascending: true })
  if (user.role === 'staff') {
    query = user.site ? query.or(`site.is.null,site.eq.${user.site}`) : query.is('site', null)
  }

  // Completions never lapse: once done, a module stays done and only gets a refresher nudge
  const [{ data: courses }, completions] = await Promise.all([query, getCompletions(user.id)])

  const latest = latestCompletions(completions)
  return ((courses ?? []) as TrainingCourse[]).map(c => {
    const done = latest.get(`${user.id}:${c.id}`)
    return {
      ...c,
      completed: Boolean(done),
      required: c.requiredScope === 'all' ? true : c.requiredScope === 'site' ? c.site === user.site : false,
      completion: done ? { completedAt: done.completedAt, expiresAt: done.expiresAt } : null,
      refresherDue: isRefresherDue(done?.expiresAt),
    }
  })
}

/** XP from completed modules and the live check-in streak (0 if it lapsed). */
export async function getLearnStats(user: User, modules: TrainingModule[]) {
  const xp = modules.filter(m => m.completed).reduce((sum, m) => sum + calculateCourseXP(m.duration), 0)
  const { data } = await createServerClient()
    .from('user_streaks')
    .select('currentStreak, lastCheckInDate')
    .eq('userId', user.id)
    .maybeSingle()
  const today = new Date().toISOString().split('T')[0]
  const fresh = data?.lastCheckInDate && Date.parse(today) - Date.parse(data.lastCheckInDate) <= 86_400_000
  return { xp, streak: fresh ? data!.currentStreak : 0 }
}
