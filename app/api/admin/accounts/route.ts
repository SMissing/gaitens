import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/db'
import { appOrigin, canHaveManagementLogin, setPasswordUrl } from '@/lib/v2/accounts'
import { logAccess } from '@/lib/v2/access-log'

async function requireAdminApi() {
  const user = await getCurrentUser()
  return user && user.role === 'admin' ? user : null
}

async function target(userId: string) {
  const admin = createAdminClient()
  const [{ data: user }, { data: link }] = await Promise.all([
    admin.from('users').select('id, name, role, site, active').eq('id', userId).maybeSingle(),
    admin.from('user_accounts').select('*').eq('userId', userId).maybeSingle(),
  ])
  return { user, link }
}

const putSchema = z.object({
  userId: z.string().uuid(),
  email: z.union([z.string().trim().toLowerCase().email().max(254), z.literal(''), z.null()]),
})

/** PUT { userId, email } sets or clears a manager's email. Changing it cancels any login they had. */
export async function PUT(request: Request) {
  const me = await requireAdminApi()
  if (!me) return NextResponse.json({ error: 'Admins only' }, { status: 403 })

  const parsed = putSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 })
  const { userId } = parsed.data
  const email = parsed.data.email || null

  const { user, link } = await target(userId)
  if (!user || !user.active) return NextResponse.json({ error: 'Account not found' }, { status: 404 })
  if (email && !canHaveManagementLogin(user.role)) {
    return NextResponse.json({ error: 'Only managers and admins get a management login' }, { status: 400 })
  }
  if ((link?.email ?? null) === email) return NextResponse.json({ ok: true })

  const admin = createAdminClient()
  if (email) {
    const { data: taken } = await admin.from('user_accounts').select('userId').eq('email', email).neq('userId', userId).maybeSingle()
    if (taken) return NextResponse.json({ error: 'Another account already uses that email' }, { status: 409 })
  }

  // A new address means a new login: remove the old Auth account so the old email stops working
  if (link?.authUserId) {
    const { error } = await admin.auth.admin.deleteUser(link.authUserId)
    if (error && !/not.*found/i.test(error.message)) {
      console.error('delete auth user', error)
      return NextResponse.json({ error: 'Could not remove the old login' }, { status: 500 })
    }
  }

  const now = new Date().toISOString()
  const { error } = email
    ? await admin.from('user_accounts').upsert(
        { userId, email, authUserId: null, invitedAt: null, invitedBy: null, linkedAt: null, updatedAt: now },
        { onConflict: 'userId' }
      )
    : await admin.from('user_accounts').delete().eq('userId', userId)
  if (error) {
    console.error('PUT /api/admin/accounts', error)
    return NextResponse.json({ error: 'Could not save the email' }, { status: 500 })
  }

  await logAccess(me, { action: 'change', resource: 'accounts', subjectId: userId, subjectName: user.name, venue: user.site, detail: email ? 'email set' : 'email removed' })
  return NextResponse.json({ ok: true })
}

const postSchema = z.object({ userId: z.string().uuid() })

/**
 * POST { userId } emails the manager: an invite to set a password, or (once they have one)
 * a reset link. This sends a real email.
 */
export async function POST(request: Request) {
  const me = await requireAdminApi()
  if (!me) return NextResponse.json({ error: 'Admins only' }, { status: 403 })

  const parsed = postSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  const { user, link } = await target(parsed.data.userId)
  if (!user || !user.active || !canHaveManagementLogin(user.role)) {
    return NextResponse.json({ error: 'Only active managers and admins get a management login' }, { status: 400 })
  }
  if (!link?.email) return NextResponse.json({ error: 'Add an email first' }, { status: 400 })

  const redirectTo = setPasswordUrl(appOrigin(request))
  const admin = createAdminClient()
  const now = new Date().toISOString()

  if (link.linkedAt) {
    const { error } = await createServerClient().auth.resetPasswordForEmail(link.email, { redirectTo })
    if (error) {
      console.error('reset email', error)
      return NextResponse.json({ error: 'Could not send the email' }, { status: 502 })
    }
    await logAccess(me, { action: 'change', resource: 'accounts', subjectId: user.id, subjectName: user.name, venue: user.site, detail: 'password reset sent' })
    return NextResponse.json({ ok: true, sent: 'reset' })
  }

  const { data, error } = await admin.auth.admin.inviteUserByEmail(link.email, {
    redirectTo,
    data: { portal_user_id: user.id, name: user.name },
  })
  if (error || !data.user) {
    console.error('invite email', error)
    const msg = error && /already/i.test(error.message) ? 'That email already has a login. Change the email or ask them to reset their password.' : 'Could not send the invite'
    return NextResponse.json({ error: msg }, { status: 502 })
  }

  const { error: saveError } = await admin
    .from('user_accounts')
    .update({ authUserId: data.user.id, invitedAt: now, invitedBy: me.id, updatedAt: now })
    .eq('userId', user.id)
  if (saveError) {
    console.error('save invite', saveError)
    return NextResponse.json({ error: 'Invite sent, but it could not be saved' }, { status: 500 })
  }

  await logAccess(me, { action: 'change', resource: 'accounts', subjectId: user.id, subjectName: user.name, venue: user.site, detail: 'invite sent' })
  return NextResponse.json({ ok: true, sent: 'invite' })
}
