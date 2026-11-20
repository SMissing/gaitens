import type { Achievement, BadgeRequest, User, UserAchievement } from '@/types/database'
import { createServerClient } from '@/lib/db'

export interface BadgeData {
  achievement: Achievement
  earned: UserAchievement | null
  request: BadgeRequest | null
}

/** Every badge with this person's progress and latest request, earned first. */
export async function getBadges(user: User) {
  const supabase = createServerClient()
  const [{ data: achievements }, { data: mine }, { data: requests }] = await Promise.all([
    supabase.from('achievements').select('*').order('requiredCount', { ascending: true, nullsFirst: false }).order('name'),
    supabase.from('user_achievements').select('*').eq('userId', user.id),
    supabase.from('badge_requests').select('*').eq('userId', user.id).order('updatedAt', { ascending: false }),
  ])

  const earnedById = new Map(((mine ?? []) as UserAchievement[]).map(ua => [ua.achievementId, ua]))
  const reqs = (requests ?? []) as BadgeRequest[]
  const badges: BadgeData[] = ((achievements ?? []) as Achievement[]).map(a => ({
    achievement: a,
    earned: earnedById.get(a.id) ?? null,
    // Pending wins over an older decline (as in V1)
    request: reqs.find(r => r.achievementId === a.id && r.status === 'pending') ?? reqs.find(r => r.achievementId === a.id) ?? null,
  }))
  const earned = badges.filter(b => b.earned?.completed)
  return { badges: [...earned, ...badges.filter(b => !b.earned?.completed)], earnedCount: earned.length }
}
