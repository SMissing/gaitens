import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { User } from '@/types/database'

/**
 * Who decides time off (Figma note on Approvals 63:565: only Chelsea approves or declines,
 * every manager can see). Accounts with the "Approves time off" tick (scripts/80) decide.
 * Until anyone active has that tick, admins decide, as they did before.
 */
export async function canApproveTimeOff(user: Pick<User, 'role' | 'approvesTimeOff'>): Promise<boolean> {
  if (user.approvesTimeOff) return true
  if (user.role !== 'admin') return false
  const { count } = await createServerClient()
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('approvesTimeOff', true)
    .eq('active', true)
  return !count
}

/** For API routes: the signed-in approver, or a 401/403 response to return. */
export async function requireTimeOffApprover(): Promise<{ user: User } | { response: NextResponse }> {
  const user = await getCurrentUser()
  if (!user) return { response: NextResponse.json({ error: 'Sign in again.' }, { status: 401 }) }
  if (!(await canApproveTimeOff(user))) {
    return { response: NextResponse.json({ error: 'Only the time off approver can decide this.' }, { status: 403 }) }
  }
  return { user }
}
