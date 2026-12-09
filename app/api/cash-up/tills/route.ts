import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/db'
import { CASH_UP_VENUES, canCashUpVenue, isVenue, type Venue } from '@/lib/v2/cash-up'
import { authorisedApiUser, getTills, isManagerRole } from '@/lib/v2/cash-up-data'

export const dynamic = 'force-dynamic'

/**
 * Tills per venue.
 *   GET   ?venue=  → { tills } (anyone who can cash up there; managers may pass &all=1 for retired too)
 *   POST  { venue, name }                     managers: add a till
 *   PATCH { id, name?, sortOrder?, active? }  managers: rename, reorder, retire or restore
 */

const venueEnum = z.enum(CASH_UP_VENUES as [Venue, ...Venue[]])
const name = z.string().trim().min(1, 'Give the till a name').max(40, 'Keep the name under 40 characters')

export async function GET(request: NextRequest) {
  const user = await authorisedApiUser()
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 })
  const venue = request.nextUrl.searchParams.get('venue')
  const manager = isManagerRole(user.role)
  if (venue !== null && !isVenue(venue)) return NextResponse.json({ error: 'Unknown venue' }, { status: 400 })
  if (venue && !canCashUpVenue(user, venue)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  if (!venue && !manager) return NextResponse.json({ error: 'Pick a venue' }, { status: 400 })
  const tills = await getTills({ venue: venue ?? undefined, includeRetired: manager && request.nextUrl.searchParams.get('all') === '1' })
  return NextResponse.json({ tills })
}

async function managerOnly() {
  const user = await authorisedApiUser()
  if (!user) return { error: NextResponse.json({ error: 'Sign in' }, { status: 401 }) }
  if (!isManagerRole(user.role)) return { error: NextResponse.json({ error: 'Only managers can set up tills' }, { status: 403 }) }
  return { user }
}

function invalid(error: unknown, label: string) {
  if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
  console.error(`Error in ${label} /api/cash-up/tills:`, error)
  return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
}

export async function POST(request: NextRequest) {
  const { error: denied } = await managerOnly()
  if (denied) return denied
  try {
    const body = z.object({ venue: venueEnum, name }).parse(await request.json())
    const db = createAdminClient()
    const { data: last } = await db
      .from('tills')
      .select('sortOrder')
      .eq('venue', body.venue)
      .order('sortOrder', { ascending: false })
      .limit(1)
      .maybeSingle()
    const { data, error } = await db
      .from('tills')
      .insert({ venue: body.venue, name: body.name, sortOrder: (last?.sortOrder ?? -1) + 1 })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ till: data })
  } catch (error) {
    return invalid(error, 'POST')
  }
}

export async function PATCH(request: NextRequest) {
  const { error: denied } = await managerOnly()
  if (denied) return denied
  try {
    const { id, ...changes } = z
      .object({
        id: z.string().uuid(),
        name: name.optional(),
        sortOrder: z.number().int().min(0).max(10_000).optional(),
        active: z.boolean().optional(),
      })
      .parse(await request.json())
    if (Object.keys(changes).length === 0) return NextResponse.json({ error: 'Nothing to change' }, { status: 400 })
    const { data, error } = await createAdminClient().from('tills').update(changes).eq('id', id).select().maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Till not found' }, { status: 404 })
    return NextResponse.json({ till: data })
  } catch (error) {
    return invalid(error, 'PATCH')
  }
}
