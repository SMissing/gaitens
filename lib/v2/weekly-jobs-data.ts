import { createAdminClient } from '@/lib/db'
import { londonTodayKey, weekStartKey, type WeeklyJob } from './weekly-jobs'

type CheckRow = { jobId: string; doneBy: { name: string } | { name: string }[] | null }

/**
 * Weekly jobs with this week's ticks (scripts/81). Tables have RLS on with no policies,
 * so this uses the service role, like the rest of the V2 maintenance data.
 */
export async function getWeeklyJobs({ includeInactive = false } = {}): Promise<{ jobs: WeeklyJob[]; weekStart: string }> {
  const supabase = createAdminClient()
  const weekStart = weekStartKey(londonTodayKey())
  let query = supabase.from('maintenance_weekly_jobs').select('id, title, venue, weekday, notes, active').order('weekday').order('title')
  if (!includeInactive) query = query.eq('active', true)
  const [{ data: jobs, error }, { data: checks }] = await Promise.all([
    query,
    supabase.from('maintenance_weekly_job_checks').select('jobId, doneBy:doneBy (name)').eq('weekStart', weekStart),
  ])
  if (error) {
    console.error('Error loading weekly jobs:', error)
    return { jobs: [], weekStart }
  }
  const done = new Map(
    ((checks ?? []) as CheckRow[]).map(c => [c.jobId, (Array.isArray(c.doneBy) ? c.doneBy[0] : c.doneBy)?.name ?? null])
  )
  return {
    weekStart,
    jobs: (jobs ?? []).map(j => ({ ...j, done: done.has(j.id), doneByName: done.get(j.id) ?? null })) as WeeklyJob[],
  }
}
