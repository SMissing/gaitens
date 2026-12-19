import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { REQUEST_KINDS } from '@/lib/v2/data-requests'

const schema = z.object({
  kind: z.enum(REQUEST_KINDS),
  details: z.string().trim().min(1, 'Tell us a bit more').max(2000),
})

/** POST: any signed in account asks about their own data or makes a complaint. */
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 })

  const { error } = await createAdminClient()
    .from('data_requests')
    .insert({ userId: user.id, userName: user.name, kind: parsed.data.kind, details: parsed.data.details })
  if (error) {
    console.error('POST /api/data-requests', error)
    return NextResponse.json({ error: 'Could not send that. Try again.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true }, { status: 201 })
}
