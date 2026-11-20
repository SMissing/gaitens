import { createServerClient } from '@/lib/db'
import type { MaintenanceRotaShift, MaintenanceShift, User } from '@/types/database'
import { getFixRequests } from './fixes-data'

const SHIFT_WITH_BREAKS = '*, breaks:maintenance_breaks (*)'

/** Your open shift (if clocked in) and recent closed shifts. Same query as GET /api/maintenance/shifts?mine=1. */
export async function getMyShifts(user: User, limit = 20) {
  const supabase = createServerClient()
  const [{ data: open }, { data: recent }] = await Promise.all([
    supabase.from('maintenance_shifts').select(SHIFT_WITH_BREAKS).eq('userId', user.id).eq('status', 'open').maybeSingle(),
    supabase
      .from('maintenance_shifts')
      .select(SHIFT_WITH_BREAKS)
      .eq('userId', user.id)
      .eq('status', 'closed')
      .order('clockInAt', { ascending: false })
      .limit(limit),
  ])
  return { openShift: (open as MaintenanceShift | null) ?? null, recent: (recent ?? []) as MaintenanceShift[] }
}

/** Today's jobs: fix requests booked for today, plus any closed today. */
export async function getTodaysJobs() {
  const today = new Date().toISOString().split('T')[0]
  const all = await getFixRequests({ limit: 300 })
  const jobs = all.filter(
    f => (f.status === 'booked' && f.bookedFor === today) || (f.status === 'done' && f.doneAt?.startsWith(today) && f.bookedFor === today)
  )
  const urgencyRank = { urgent: 0, week: 1, low: 2 } as const
  // Open requests, most urgent first then oldest, for the "Needs booking" preview on Today
  const open = all
    .filter(f => f.status === 'open')
    .sort((a, b) => urgencyRank[a.urgency] - urgencyRank[b.urgency] || a.createdAt.localeCompare(b.createdAt))
  return { jobs, open, openCount: open.length }
}

/** Your next few shifts on the maintenance rota, from today. */
export async function getUpcomingRota(user: User, limit = 3) {
  const today = new Date().toISOString().split('T')[0]
  const { data } = await createServerClient()
    .from('maintenance_rota')
    .select('*')
    .eq('userId', user.id)
    .gte('date', today)
    .order('date', { ascending: true })
    .order('startTime', { ascending: true, nullsFirst: true })
    .limit(limit)
  return (data ?? []) as MaintenanceRotaShift[]
}
