import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { canCashUpVenue, isDateKey, isVenue, londonToday } from '@/lib/v2/cash-up'
import { authorisedApiUser, createCashUp, isManagerRole, listCashUps, venueDayStatus } from '@/lib/v2/cash-up-data'
import { submitSchema } from '@/lib/v2/cash-up-schema'

export const dynamic = 'force-dynamic'

/**
 * Cash ups.
 *   POST { venue, tillId, tradingDate, floatPence, counts, receipts, payouts, takings?: { cashPence, cardPence }, replaceId? }
 *        → { id, venueDay: { tillsIn, tillsTotal, differencePence } }, or 409 { existingId } when that till
 *          already has one for that day, or 409 { stale } when the one being replaced has already changed,
 *          or 400 { needTakings } when nobody has put in the venue's Cash and Card taken for that day
 *   GET  ?venue=garrison|spirits|bassment|all &from &to → { cashUps } (managers)
 */

export async function POST(request: NextRequest) {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  try {
    const { replaceId, ...input } = submitSchema.parse(await request.json())
    if (!canCashUpVenue(user, input.venue)) return NextResponse.json({ error: 'You can’t cash up at this venue' }, { status: 403 })
    if (replaceId && !isManagerRole(user.role)) return NextResponse.json({ error: 'Only a manager can replace a cash up' }, { status: 403 })
    if (input.tradingDate > londonToday(new Date())) return NextResponse.json({ error: 'That date hasn’t happened yet' }, { status: 400 })

    const result = await createCashUp(user, input, replaceId)
    if ('conflict' in result) {
      return NextResponse.json({ error: 'This till has already been cashed up for that day', existingId: result.conflict }, { status: 409 })
    }
    if ('stale' in result) return NextResponse.json({ error: 'The cash up you’re replacing has changed. Go back and check.', stale: true }, { status: 409 })
    if ('needTakings' in result) {
      return NextResponse.json({ error: 'Put in the venue’s cash and card taken first', needTakings: true }, { status: 400 })
    }
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 })
    const venueDay = await venueDayStatus(input.venue, input.tradingDate).catch(() => null)
    return NextResponse.json({ ...result, venueDay })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error('Error in POST /api/cash-up:', error)
    return NextResponse.json({ error: 'That didn’t save. Try again.' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  if (!isManagerRole(user.role)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  const p = request.nextUrl.searchParams
  const venue = p.get('venue') ?? 'all'
  const from = p.get('from')
  const to = p.get('to')
  if ((venue !== 'all' && !isVenue(venue)) || !isDateKey(from) || !isDateKey(to) || from > to) {
    return NextResponse.json({ error: 'Pick a venue and dates' }, { status: 400 })
  }
  return NextResponse.json({ cashUps: await listCashUps({ venue, from, to }) })
}
