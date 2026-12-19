import { NextRequest, NextResponse } from 'next/server'
import { canCashUpVenue, isDateKey, isVenue } from '@/lib/v2/cash-up'
import { authorisedApiUser, findLiveCashUp, findLiveTakings } from '@/lib/v2/cash-up-data'
import { createAdminClient } from '@/lib/db'

export const dynamic = 'force-dynamic'

/**
 * GET ?tillId=&date= → { existing: { id, createdBy, createdByName, createdAt } | null, takings: { cashPence, cardPence, createdByName } | null }.
 * Flags a till and day already cashed up, and whether the venue's Cash and Card taken are in for that day.
 */
export async function GET(request: NextRequest) {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  const tillId = request.nextUrl.searchParams.get('tillId')
  const date = request.nextUrl.searchParams.get('date')
  if (!tillId || !/^[0-9a-f-]{36}$/i.test(tillId) || !isDateKey(date)) return NextResponse.json({ error: 'Pick a till and date' }, { status: 400 })

  const { data: till } = await createAdminClient().from('tills').select('venue').eq('id', tillId).maybeSingle()
  if (!till || !isVenue(till.venue)) return NextResponse.json({ error: 'Till not found' }, { status: 404 })
  if (!canCashUpVenue(user, till.venue)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })

  const [existing, takings] = await Promise.all([findLiveCashUp(tillId, date), findLiveTakings(till.venue, date)])
  return NextResponse.json({
    existing,
    takings: takings && { cashPence: takings.cashPence, cardPence: takings.cardPence, createdByName: takings.createdByName },
  })
}
