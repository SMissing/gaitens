import { createServerClient } from '@/lib/db'
import type { Notice, User } from '@/types/database'

export interface HomeNotice extends Notice {
  read: boolean
  author: { name: string; role: string | null } | null
}

/** Active notices (pinned first, newest first) with this user's read state and the author. */
export async function getNoticesForUser(user: User, limit?: number): Promise<HomeNotice[]> {
  const supabase = createServerClient()

  let query = supabase
    .from('notices')
    .select('*')
    .or(`expiresAt.is.null,expiresAt.gt.${new Date().toISOString()}`)
    .order('pinned', { ascending: false })
    .order('createdAt', { ascending: false })
  if (limit) query = query.limit(limit)

  const [{ data: rows }, { data: reads }] = await Promise.all([
    query,
    supabase.from('notice_reads').select('noticeId').eq('userId', user.id),
  ])

  const notices = (rows ?? []) as Notice[]
  const readIds = new Set((reads ?? []).map((r: { noticeId: string }) => r.noticeId))
  const authorIds = Array.from(new Set(notices.map(n => n.createdBy).filter(Boolean)))
  const { data: authors } = authorIds.length
    ? await supabase.from('users').select('id, name, role').in('id', authorIds)
    : { data: [] as { id: string; name: string; role: string | null }[] }
  const authorById = new Map((authors ?? []).map(a => [a.id, a]))

  return notices.map(n => {
    const a = authorById.get(n.createdBy)
    return { ...n, read: readIds.has(n.id), author: a ? { name: a.name, role: a.role ?? null } : null }
  })
}
