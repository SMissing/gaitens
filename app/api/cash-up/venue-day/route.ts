import { NextRequest, NextResponse } from 'next/server'
import { canCashUpVenue, isDateKey, isVenue } from '@/lib/v2/cash-up'
import { authorisedApiUser, venueDayStatus } from '@/lib/v2/cash-up-data'

export const dynamic = 'force-dynamic'

/** GET ?venue=&date= → { venueDay: { tillsIn, tillsTotal, differencePence } }: how far a venue's day has got */
export async function GET(request: NextRequest) {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  const venue = request.nextUrl.searchParams.get('venue')
  const date = request.nextUrl.searchParams.get('date')
  if (!isVenue(venue) || !isDateKey(date)) return NextResponse.json({ error: 'Pick a venue and date' }, { status: 400 })
  if (!canCashUpVenue(user, venue)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  return NextResponse.json({ venueDay: await venueDayStatus(venue, date) })
}
