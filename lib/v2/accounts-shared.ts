import type { UserRole } from '@/types/database'

/**
 * Management login (Supabase Auth email + password) for managers and admins. The link between
 * a portal user and their Auth account lives in user_accounts, which only the server can read.
 * Until release the 4 digit code keeps working for everyone.
 */
export type LoginKind = 'management' | 'invited' | 'email' | 'code'

export interface AccountRow {
  id: string
  name: string
  role: UserRole
  site: string | null
  isMaintenance: boolean
  email: string | null
  invitedAt: string | null
  linkedAt: string | null
  lastLoginAt: string | null
  login: LoginKind
}

export const MANAGEMENT_ROLES: UserRole[] = ['manager', 'admin']
export const canHaveManagementLogin = (role: string) => (MANAGEMENT_ROLES as string[]).includes(role)

export const LOGIN_LABEL: Record<LoginKind, string> = {
  management: 'Management login',
  invited: 'Invite sent',
  email: 'Email added',
  code: '4 digit code',
}

export interface LinkRow {
  userId: string
  authUserId: string | null
  email: string
  invitedAt: string | null
  linkedAt: string | null
  lastLoginAt: string | null
}

export function loginKind(link: Pick<LinkRow, 'linkedAt' | 'invitedAt'> | null | undefined): LoginKind {
  if (!link) return 'code'
  if (link.linkedAt) return 'management'
  if (link.invitedAt) return 'invited'
  return 'email'
}
