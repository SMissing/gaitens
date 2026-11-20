import { createAdminClient } from '@/lib/db'
import type { FixRequest, FixStatus } from './fixes'

/** Fix requests with the requester's name (maintenance_requests is service-role only). */
export async function getFixRequests(filter: { status?: FixStatus; requestedBy?: string; limit?: number } = {}) {
  const supabase = createAdminClient()
  let query = supabase.from('maintenance_requests').select('*').order('createdAt', { ascending: false })
  if (filter.status) query = query.eq('status', filter.status)
  if (filter.requestedBy) query = query.eq('requestedBy', filter.requestedBy)
  if (filter.limit) query = query.limit(filter.limit)

  const { data, error } = await query
  if (error) {
    console.error('Error fetching maintenance requests:', error)
    return []
  }
  const rows = (data ?? []) as FixRequest[]
  const ids = Array.from(new Set(rows.map(r => r.requestedBy)))
  const { data: users } = ids.length
    ? await supabase.from('users').select('id, name').in('id', ids)
    : { data: [] as { id: string; name: string }[] }
  const nameById = new Map((users ?? []).map(u => [u.id, u.name]))
  return rows.map(r => ({ ...r, requesterName: nameById.get(r.requestedBy) ?? null }))
}
