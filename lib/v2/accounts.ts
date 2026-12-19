import { createAdminClient } from '@/lib/db'
import type { UserRole } from '@/types/database'
import { canHaveManagementLogin, loginKind, type AccountRow, type LinkRow } from './accounts-shared'

export * from './accounts-shared'

export async function getAccounts(): Promise<AccountRow[]> {
  const admin = createAdminClient()
  const [{ data: users, error }, { data: links }] = await Promise.all([
    admin.from('users').select('id, name, role, site, isMaintenance').eq('active', true).order('name'),
    admin.from('user_accounts').select('userId, authUserId, email, invitedAt, linkedAt, lastLoginAt'),
  ])
  if (error) throw new Error(error.message)
  const byUser = new Map(((links ?? []) as LinkRow[]).map(l => [l.userId, l]))
  return (users ?? []).map(u => {
    const link = byUser.get(u.id)
    return {
      id: u.id,
      name: u.name,
      role: u.role as UserRole,
      site: u.site,
      isMaintenance: !!u.isMaintenance,
      email: link?.email ?? null,
      invitedAt: link?.invitedAt ?? null,
      linkedAt: link?.linkedAt ?? null,
      lastLoginAt: link?.lastLoginAt ?? null,
      login: loginKind(link),
    }
  })
}

/** The portal user for a Supabase Auth account, only while they are an active manager or admin. */
export async function userForAuthAccount(authUserId: string) {
  const admin = createAdminClient()
  const { data: link } = await admin.from('user_accounts').select('userId').eq('authUserId', authUserId).maybeSingle()
  if (!link) return null
  const { data: user } = await admin
    .from('users')
    .select('id, name, role, site, active')
    .eq('id', link.userId)
    .eq('active', true)
    .maybeSingle()
  if (!user || !canHaveManagementLogin(user.role)) return null
  return user as { id: string; name: string; role: UserRole; site: string | null; active: boolean }
}

/** Where invite and reset emails send people back to. */
export function setPasswordUrl(origin: string) {
  return `${origin.replace(/\/$/, '')}/login/management/set-password`
}

export function appOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL
  if (configured) return configured
  return new URL(request.url).origin
}
