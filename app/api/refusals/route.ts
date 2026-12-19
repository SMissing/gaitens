import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { REFUSAL_ITEMS, REFUSAL_REASONS, REFUSAL_VENUES } from '@/lib/v2/refusals'

export const dynamic = 'force-dynamic'

const schema = z.object({
  venue: z.enum(REFUSAL_VENUES),
  reason: z.enum(REFUSAL_REASONS),
  item: z.enum(REFUSAL_ITEMS),
  description: z.string().trim().max(500).optional().nullable(),
})

/**
 * POST: log a refusal. Every signed-in account can (staff, managers, admins, maintenance).
 * Name and time are added here, never taken from the client. Refusals are kept forever:
 * there is no edit or delete route.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Pick a reason, what they tried to buy and the venue.' }, { status: 400 })
  const { venue, reason, item, description } = parsed.data

  const { data, error } = await createAdminClient()
    .from('refusals')
    .insert({
      venue,
      reason,
      item,
      description: description || null,
      loggedBy: user.id,
      loggedByName: user.name,
    })
    .select('id, refusedAt')
    .single()

  if (error) {
    console.error('POST /api/refusals', error)
    return NextResponse.json({ error: 'That didn’t save. Try again.' }, { status: 500 })
  }
  return NextResponse.json({ refusal: data }, { status: 201 })
}
