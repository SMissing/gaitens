import { createAdminClient } from '@/lib/db'
import type { Shoutout } from '@/types/database'

export interface ShoutoutRow extends Shoutout {
  from: { name: string } | null
  to: { name: string; site: string | null } | null
}

/** Newest shout-outs with both names (shoutouts is service-role only). */
export async function getShoutouts(limit = 30): Promise<ShoutoutRow[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('shoutouts')
    .select('*')
    .order('createdAt', { ascending: false })
    .limit(limit)
  if (error) {
    console.error('Error fetching shoutouts:', error)
    return []
  }

  const rows = (data ?? []) as Shoutout[]
  const ids = Array.from(new Set(rows.flatMap(r => [r.fromUserId, r.toUserId])))
  const { data: users } = ids.length
    ? await supabase.from('users').select('id, name, site').in('id', ids)
    : { data: [] as { id: string; name: string; site: string | null }[] }
  const byId = new Map((users ?? []).map(u => [u.id, u]))

  return rows.map(r => {
    const from = byId.get(r.fromUserId)
    const to = byId.get(r.toUserId)
    return { ...r, from: from ? { name: from.name } : null, to: to ? { name: to.name, site: to.site } : null }
  })
}
