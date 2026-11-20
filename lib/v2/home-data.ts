import { createServerClient } from '@/lib/db'
import { getCurrentVotingMonth } from '@/lib/date-utils'
import { calculateCourseXP } from '@/lib/training-xp'
import type { User } from '@/types/database'
import { getEvents, type CalendarEvent } from './events-data'
import { getShoutouts, type ShoutoutRow } from './shoutouts-data'
import { getNoticesForUser, type HomeNotice } from './notices-data'
import { getCompletions, isRefresherDue, latestCompletions } from './training-completions'

export type { HomeNotice }

export interface HomeTraining {
  total: number
  completed: number
  percent: number
  next: { id: string; title: string; duration: number | null; required: boolean } | null
  /** A finished module that's due a refresher (it still counts as done) */
  refresher: { id: string; title: string; completedAt: string } | null
}

export interface HomeData {
  training: HomeTraining
  notices: HomeNotice[]
  unreadCount: number
  hasVoted: boolean
  xp: number
  streak: number
  /** Mon..Sun of the current week, true where the user checked in */
  weekCheckIns: boolean[]
  badges: { earned: number; total: number }
  /** Approved days this year: already taken, and still to come. No allowance is stored. */
  timeOff: { usedDays: number; upcomingDays: number; pending: number }
  events: CalendarEvent[]
  shoutouts: ShoutoutRow[]
}

const DAY_MS = 86_400_000

function isoDate(d: Date) {
  return d.toISOString().split('T')[0]
}

/** Monday of the current week (UTC date string) */
function startOfWeek(now: Date) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const offset = (d.getUTCDay() + 6) % 7
  return new Date(d.getTime() - offset * DAY_MS)
}

/** Inclusive day count of [start, end] clipped to [windowStart, windowEnd] (ms timestamps) */
function overlapDays(start: string, end: string, windowStart: number, windowEnd: number) {
  const from = Math.max(Date.parse(start), windowStart)
  const to = Math.min(Date.parse(end), windowEnd)
  return to < from ? 0 : Math.round((to - from) / DAY_MS) + 1
}

/**
 * Everything the V2 Home tab shows, read from the existing tables only.
 * Mirrors the rules in /api/training, /api/notices/unread and /api/employee-votes.
 */
export async function getHomeData(user: User): Promise<HomeData> {
  const supabase = createServerClient()
  const now = new Date()
  const today = isoDate(now)
  const year = now.getUTCFullYear()
  const weekStart = startOfWeek(now)

  let coursesQuery = supabase
    .from('training_courses')
    .select('id, title, duration, site, requiredScope, createdAt')
    .eq('active', true)
    .order('createdAt', { ascending: true })
  if (user.role === 'staff') {
    coursesQuery = user.site
      ? coursesQuery.or(`site.is.null,site.eq.${user.site}`)
      : coursesQuery.is('site', null)
  }

  const [
    coursesRes,
    completionsRes,
    notices,
    voteRes,
    streakRes,
    checkInsRes,
    earnedRes,
    totalBadgesRes,
    holidaysRes,
    events,
    shoutouts,
  ] = await Promise.all([
    coursesQuery,
    // Completions never lapse; an old one just earns a refresher nudge
    getCompletions(user.id),
    getNoticesForUser(user, 20),
    supabase
      .from('employee_votes')
      .select('id')
      .eq('voterId', user.id)
      .eq('month', getCurrentVotingMonth())
      .maybeSingle(),
    supabase.from('user_streaks').select('currentStreak, lastCheckInDate').eq('userId', user.id).maybeSingle(),
    supabase
      .from('daily_checkins')
      .select('checkInDate')
      .eq('userId', user.id)
      .gte('checkInDate', isoDate(weekStart)),
    supabase
      .from('user_achievements')
      .select('id', { count: 'exact', head: true })
      .eq('userId', user.id)
      .eq('completed', true),
    supabase.from('achievements').select('id', { count: 'exact', head: true }),
    supabase
      .from('holiday_requests')
      .select('startDate, endDate, status')
      .eq('userId', user.id)
      .in('status', ['approved', 'pending'])
      .gte('endDate', `${year}-01-01`),
    getEvents(user, 'upcoming', 6),
    getShoutouts(3),
  ])

  // Training: progress over required modules when there are any, otherwise over everything visible
  const courses = (coursesRes.data ?? []).map((c: any) => ({
    ...c,
    required:
      c.requiredScope === 'all' ? true : c.requiredScope === 'site' ? c.site === user.site : false,
  }))
  const latest = latestCompletions(completionsRes)
  const completedIds = new Set(Array.from(latest.values()).map(c => c.courseId))
  // Oldest refresher first, required modules before optional ones
  const refresherCourse = courses
    .filter(c => isRefresherDue(latest.get(`${user.id}:${c.id}`)?.expiresAt))
    .sort((a, b) =>
      a.required !== b.required
        ? (a.required ? -1 : 1)
        : latest.get(`${user.id}:${a.id}`)!.completedAt.localeCompare(latest.get(`${user.id}:${b.id}`)!.completedAt)
    )[0]
  const tracked = courses.some(c => c.required) ? courses.filter(c => c.required) : courses
  const trackedDone = tracked.filter(c => completedIds.has(c.id)).length
  const next =
    courses.find(c => c.required && !completedIds.has(c.id)) ??
    courses.find(c => !completedIds.has(c.id)) ??
    null
  const xp = courses
    .filter(c => completedIds.has(c.id))
    .reduce((sum, c) => sum + calculateCourseXP(c.duration), 0)

  // Streak only counts if the last check-in was today or yesterday
  const streakRow = streakRes.data as { currentStreak: number; lastCheckInDate: string | null } | null
  const lastCheckIn = streakRow?.lastCheckInDate ? Date.parse(streakRow.lastCheckInDate) : 0
  const streak = streakRow && Date.parse(today) - lastCheckIn <= DAY_MS ? streakRow.currentStreak : 0

  const checkedIn = new Set((checkInsRes.data ?? []).map((c: any) => c.checkInDate))
  const weekCheckIns = Array.from({ length: 7 }, (_, i) =>
    checkedIn.has(isoDate(new Date(weekStart.getTime() + i * DAY_MS)))
  )

  const holidays = (holidaysRes.data ?? []) as { startDate: string; endDate: string; status: string }[]
  const approved = holidays.filter(h => h.status === 'approved')
  const todayMs = Date.parse(today)
  const usedDays = approved.reduce(
    (sum, h) => sum + overlapDays(h.startDate, h.endDate, Date.UTC(year, 0, 1), todayMs - DAY_MS),
    0
  )
  const upcomingDays = approved.reduce(
    (sum, h) => sum + overlapDays(h.startDate, h.endDate, todayMs, Date.UTC(year, 11, 31)),
    0
  )

  return {
    training: {
      total: tracked.length,
      completed: trackedDone,
      percent: tracked.length ? Math.round((trackedDone / tracked.length) * 100) : 0,
      next: next
        ? { id: next.id, title: next.title, duration: next.duration ?? null, required: next.required }
        : null,
      refresher: refresherCourse
        ? { id: refresherCourse.id, title: refresherCourse.title, completedAt: latest.get(`${user.id}:${refresherCourse.id}`)!.completedAt }
        : null,
    },
    notices,
    unreadCount: notices.filter(n => !n.read).length,
    hasVoted: Boolean(voteRes.data),
    xp,
    streak,
    weekCheckIns,
    badges: { earned: earnedRes.count ?? 0, total: totalBadgesRes.count ?? 0 },
    timeOff: { usedDays, upcomingDays, pending: holidays.filter(h => h.status === 'pending').length },
    events,
    shoutouts,
  }
}
