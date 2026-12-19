import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createSession } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { userForAuthAccount } from '@/lib/v2/accounts'

const schema = z.object({ accessToken: z.string().min(20).max(4000) })

/**
 * Called by the set password page once the new password is saved. Checks the Supabase Auth
 * token, marks the management login as set up and signs the manager in.
 */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  const admin = createAdminClient()
  const { data, error } = await admin.auth.getUser(parsed.data.accessToken)
  if (error || !data.user) return NextResponse.json({ error: 'That link has expired. Ask an admin to send a new one.' }, { status: 401 })

  const user = await userForAuthAccount(data.user.id)
  if (!user) return NextResponse.json({ error: 'This login is not active. Ask an admin.' }, { status: 403 })

  const now = new Date().toISOString()
  await admin.from('user_accounts').update({ linkedAt: now, lastLoginAt: now, updatedAt: now }).eq('userId', user.id)
  await createSession(user.id, user.role)
  return NextResponse.json({ ok: true })
}
