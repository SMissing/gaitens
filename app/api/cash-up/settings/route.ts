import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { authorisedApiUser, getCashUpSettings, isManagerRole, saveCashUpSettings } from '@/lib/v2/cash-up-data'

export const dynamic = 'force-dynamic'

/**
 * Verdict limits: within okPence either way "Makes sense", within offPence "A bit off", beyond "A problem".
 *   GET   → { okPence, offPence } (managers)
 *   PATCH { okPence, offPence } (admins)
 */

export async function GET() {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  if (!isManagerRole(user.role)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  return NextResponse.json(await getCashUpSettings())
}

export async function PATCH(request: NextRequest) {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  if (user.role !== 'admin') return NextResponse.json({ error: 'Only admins can change the limits' }, { status: 403 })
  try {
    const limits = z
      .object({ okPence: z.number().int().min(0).max(10_000_000), offPence: z.number().int().min(1).max(10_000_000) })
      .refine(l => l.okPence < l.offPence, '“A bit off” has to be bigger than “Makes sense”')
      .parse(await request.json())
    await saveCashUpSettings(limits)
    return NextResponse.json(limits)
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error('Error in PATCH /api/cash-up/settings:', error)
    return NextResponse.json({ error: 'That didn’t save' }, { status: 500 })
  }
}
