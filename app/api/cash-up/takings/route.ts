import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { londonToday } from '@/lib/v2/cash-up'
import { authorisedApiUser, isManagerRole, saveTakings } from '@/lib/v2/cash-up-data'
import { takingsPutSchema } from '@/lib/v2/cash-up-schema'

export const dynamic = 'force-dynamic'

/**
 * A venue's Cash taken and Card taken for a trading day. Managers and admins.
 *   PUT { venue, tradingDate, cashPence, cardPence } → put them in, or correct them (the old figures are kept on record)
 */
export async function PUT(request: NextRequest) {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  if (!isManagerRole(user.role)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  try {
    const body = takingsPutSchema.parse(await request.json())
    if (body.tradingDate > londonToday(new Date())) return NextResponse.json({ error: 'That date hasn’t happened yet' }, { status: 400 })
    const result = await saveTakings(user, body, 'correct')
    if (result === 'conflict') return NextResponse.json({ error: 'Someone else just changed these. Close and try again.' }, { status: 409 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error('Error in PUT /api/cash-up/takings:', error)
    return NextResponse.json({ error: 'That didn’t save. Try again.' }, { status: 500 })
  }
}
