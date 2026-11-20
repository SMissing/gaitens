import { createAdminClient } from '@/lib/db'
import { checkStatus, type Checkpoint, type CheckState } from './checkpoints'

export interface CheckpointScan {
  id: string
  checkpointId: string
  scannedAt: string
  note: string | null
  userName: string | null
}

export interface CheckpointWithStatus extends Checkpoint {
  state: CheckState
  dueAt: string | null
  lastScan: CheckpointScan | null
}

/** All checkpoints (newest first) with their latest scan and current state. Service-role only. */
export async function getCheckpoints(includeArchived = false): Promise<CheckpointWithStatus[]> {
  const supabase = createAdminClient()
  let query = supabase.from('checkpoints').select('*').order('createdAt', { ascending: false })
  if (!includeArchived) query = query.eq('active', true)
  const { data } = await query
  const checkpoints = (data ?? []) as Checkpoint[]
  if (checkpoints.length === 0) return []

  const scans = await getRecentScans(checkpoints.map(c => c.id), 200)
  const now = new Date()
  return checkpoints.map(cp => {
    const lastScan = scans.find(s => s.checkpointId === cp.id) ?? null
    const { state, dueAt } = checkStatus(cp, lastScan?.scannedAt ?? null, now)
    return { ...cp, state, dueAt: dueAt?.toISOString() ?? null, lastScan }
  })
}

export async function getRecentScans(checkpointIds: string[], limit = 50): Promise<CheckpointScan[]> {
  if (checkpointIds.length === 0) return []
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('checkpoint_scans')
    .select('id, checkpointId, scannedAt, note, userId')
    .in('checkpointId', checkpointIds)
    .order('scannedAt', { ascending: false })
    .limit(limit)
  const rows = data ?? []
  const userIds = Array.from(new Set(rows.map(r => r.userId)))
  const { data: users } = userIds.length
    ? await supabase.from('users').select('id, name').in('id', userIds)
    : { data: [] as { id: string; name: string }[] }
  const nameById = new Map((users ?? []).map(u => [u.id, u.name]))
  return rows.map(r => ({
    id: r.id,
    checkpointId: r.checkpointId,
    scannedAt: r.scannedAt,
    note: r.note,
    userName: nameById.get(r.userId) ?? null,
  }))
}
