import { createAdminClient } from '@/lib/db'
import type { DataRequest } from './data-requests-shared'

export * from './data-requests-shared'

export async function getDataRequests(opts: { userId?: string } = {}): Promise<DataRequest[]> {
  let q = createAdminClient().from('data_requests').select('*').order('createdAt', { ascending: false }).limit(200)
  if (opts.userId) q = q.eq('userId', opts.userId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return (data ?? []) as DataRequest[]
}
