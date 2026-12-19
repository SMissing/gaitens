import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createSession, isCodeLocked, recordFailedAttempt, clearFailedAttempts } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/db'
import { userForAuthAccount } from '@/lib/v2/accounts'

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
})

const WRONG = 'That email and password do not match'

/**
 * Management login: email + password checked by Supabase Auth, then the usual signed portal
 * session. Only active managers and admins with a linked account get in.
 */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter your email and password' }, { status: 400 })
  const { email, password } = parsed.data
  const lockKey = `mgmt:${email}`

  if (isCodeLocked(lockKey)) {
    return NextResponse.json({ error: 'Too many tries. Wait 5 minutes and try again.' }, { status: 429 })
  }

  const supabase = createServerClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) {
    recordFailedAttempt(lockKey)
    return NextResponse.json({ error: WRONG }, { status: 401 })
  }
  // We only needed the password check; the portal keeps its own session
  await supabase.auth.signOut().catch(() => {})

  const user = await userForAuthAccount(data.user.id)
  if (!user) {
    recordFailedAttempt(lockKey)
    return NextResponse.json({ error: 'This login is not active. Ask an admin.' }, { status: 403 })
  }

  clearFailedAttempts(lockKey)
  await createSession(user.id, user.role)
  const now = new Date().toISOString()
  await createAdminClient().from('user_accounts').update({ lastLoginAt: now, linkedAt: now }).eq('userId', user.id).is('linkedAt', null)
  await createAdminClient().from('user_accounts').update({ lastLoginAt: now }).eq('userId', user.id)

  return NextResponse.json({ ok: true })
}
