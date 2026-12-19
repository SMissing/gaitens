import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createSession, getUserByStaffCode, isCodeLocked, recordFailedAttempt, clearFailedAttempts } from '@/lib/auth'

const schema = z.object({
  userId: z.string().uuid(),
  staffCode: z.string().regex(/^\d{4}$/),
})

/**
 * Finish a 4 digit code sign in. The code is checked again here: the name confirmation step
 * only shows who the code belongs to, it is not proof. Before this, any user id signed in.
 */
export async function POST(request: NextRequest) {
  try {
    const parsed = schema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter your 4 digit code' }, { status: 400 })
    }
    const { userId, staffCode } = parsed.data

    if (isCodeLocked(staffCode)) {
      return NextResponse.json({ error: 'Too many tries. Wait 5 minutes and try again.' }, { status: 429 })
    }

    const user = await getUserByStaffCode(staffCode)
    if (!user || user.id !== userId) {
      recordFailedAttempt(staffCode)
      return NextResponse.json({ error: 'Invalid staff code' }, { status: 401 })
    }

    // At release (RELEASE_CHECKLIST.md) managers and admins move to the management login only
    if (process.env.MANAGEMENT_LOGIN_REQUIRED === 'true' && (user.role === 'manager' || user.role === 'admin')) {
      return NextResponse.json({ error: 'Managers use the management login (email and password).' }, { status: 403 })
    }

    await createSession(user.id, user.role)
    clearFailedAttempts(staffCode)
    // (The old last_login_at update is gone: users has no such column, so it never saved.)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('POST /api/auth/login', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
