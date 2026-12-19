import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isCodeLocked, recordFailedAttempt } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/db'
import { appOrigin, setPasswordUrl } from '@/lib/v2/accounts'

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) })

/**
 * Forgot password. Always answers the same way so it can't be used to find out who has an
 * account; only emails addresses that belong to a set up management login.
 */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter your email' }, { status: 400 })
  const { email } = parsed.data
  const key = `reset:${email}`
  const done = NextResponse.json({ ok: true })

  if (isCodeLocked(key)) return done
  recordFailedAttempt(key) // at most 5 emails per address every 5 minutes

  const { data: link } = await createAdminClient().from('user_accounts').select('linkedAt').eq('email', email).maybeSingle()
  if (!link?.linkedAt) return done

  const { error } = await createServerClient().auth.resetPasswordForEmail(email, { redirectTo: setPasswordUrl(appOrigin(request)) })
  if (error) console.error('reset email', error.message)
  return done
}
