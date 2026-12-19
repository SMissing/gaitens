import { createAdminClient } from '@/lib/db'
import type { User } from '@/types/database'

/** Who opened private information (Figma: Admin · Access log 152:899). Admins only. */
export type AccessAction = 'view' | 'download' | 'export' | 'change'

export interface AccessEntry {
  id: string
  userId: string | null
  userName: string
  action: AccessAction
  resource: string
  subjectId: string | null
  subjectName: string | null
  venue: string | null
  detail: string | null
  createdAt: string
}

/** What each resource reads as in the log ("opened the barred list"). */
export const RESOURCE_LABEL: Record<string, string> = {
  barred_list: 'the barred list',
  refusals: 'the refusals log',
  refusals_export: 'a refusals PDF',
  staff_profile: "a staff profile",
  disciplinaries: 'disciplinaries',
  reports: 'reports and grievances',
  data_requests: 'data requests',
  accounts: 'management logins',
  emergency_contact: 'an emergency contact',
  staff_document: 'a staff document',
}

export const RETENTION_MONTHS = 12

interface LogInput {
  action?: AccessAction
  resource: string
  subjectId?: string | null
  subjectName?: string | null
  venue?: string | null
  detail?: string | null
}

/**
 * Record that someone opened private information. Never throws and never blocks the page:
 * a failed write is logged to the server console and the page still loads.
 */
export async function logAccess(user: Pick<User, 'id' | 'name' | 'site'>, input: LogInput): Promise<void> {
  try {
    const { error } = await createAdminClient()
      .from('access_log')
      .insert({
        userId: user.id,
        userName: user.name,
        action: input.action ?? 'view',
        resource: input.resource.slice(0, 60),
        subjectId: input.subjectId ?? null,
        subjectName: input.subjectName ?? null,
        venue: input.venue ?? user.site ?? null,
        detail: input.detail ? input.detail.slice(0, 300) : null,
      })
    if (error) console.error('access log write failed:', error.message)
  } catch (err) {
    console.error('access log write failed:', err)
  }
}

/** Newest first. Prunes anything past the retention window first. */
export async function getAccessLog({ limit = 200, userId }: { limit?: number; userId?: string } = {}): Promise<AccessEntry[]> {
  const admin = createAdminClient()
  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - RETENTION_MONTHS)
  await admin.from('access_log').delete().lt('createdAt', cutoff.toISOString())

  let q = admin.from('access_log').select('*').order('createdAt', { ascending: false }).limit(limit)
  if (userId) q = q.eq('userId', userId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return (data ?? []) as AccessEntry[]
}

/** "James H." */
export function shortPerson(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'Someone'
  if (parts.length === 1) return parts[0]
  return `${parts[0]} ${parts[parts.length - 1][0]}.`
}

/** "James H. opened Joe B.'s staff profile" */
export function describeAccess(e: AccessEntry): string {
  const who = shortPerson(e.userName)
  const verb = e.action === 'download' ? 'downloaded' : e.action === 'export' ? 'exported' : e.action === 'change' ? 'changed' : 'opened'
  const what = RESOURCE_LABEL[e.resource] ?? e.resource.replace(/_/g, ' ')
  if (e.subjectName) {
    const thing = what.replace(/^(a|an|the) /, '')
    return `${who} ${verb} ${shortPerson(e.subjectName)}'s ${thing}`
  }
  return `${who} ${verb} ${what}`
}
