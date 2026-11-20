import { createAdminClient } from '@/lib/db'

/**
 * Training completions are permanent: once someone finishes a module it stays finished.
 * `expiresAt` (completedAt + 4 months) is now only the date a refresher is suggested.
 * The live V1 app still treats a past expiresAt as "not done"; V2 doesn't.
 */
export interface CompletionRow {
  userId: string
  courseId: string
  completedAt: string
  expiresAt: string | null
}

/** Past the refresher date (client-safe logic duplicated in lib/v2/learn.ts#needsRefresher). */
export function isRefresherDue(expiresAt: string | null | undefined, now = Date.now()) {
  return Boolean(expiresAt) && Date.parse(expiresAt!) <= now
}

/** Keep only the latest completion per person and module (older rows are earlier rounds). */
export function latestCompletions(rows: CompletionRow[]) {
  const latest = new Map<string, CompletionRow>()
  for (const r of rows) {
    const key = `${r.userId}:${r.courseId}`
    const prev = latest.get(key)
    if (!prev || r.completedAt > prev.completedAt) latest.set(key, r)
  }
  return latest
}

/** Every completion (optionally for one person), paged past Supabase's 1000-row limit. */
export async function getCompletions(userId?: string): Promise<CompletionRow[]> {
  const supabase = createAdminClient()
  const rows: CompletionRow[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    let query = supabase
      .from('training_completions')
      .select('userId, courseId, completedAt, expiresAt')
      .order('completedAt', { ascending: true })
      .range(from, from + PAGE - 1)
    if (userId) query = query.eq('userId', userId)
    const { data, error } = await query
    if (error) {
      console.error('Error loading training completions:', error)
      break
    }
    rows.push(...((data ?? []) as CompletionRow[]))
    if (!data || data.length < PAGE) break
  }
  return rows
}
