import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { REQUEST_STATUSES } from '@/lib/v2/data-requests'
import { logAccess } from '@/lib/v2/access-log'

const schema = z.object({
  status: z.enum(REQUEST_STATUSES),
  response: z.string().trim().max(2000).optional(),
})

/** PATCH: admins move a request along and write the reply the staff member sees. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Admins only' }, { status: 403 })
  if (!z.string().uuid().safeParse(params.id).success) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })

  const { data, error } = await createAdminClient()
    .from('data_requests')
    .update({
      status: parsed.data.status,
      response: parsed.data.response || null,
      handledBy: user.id,
      handledByName: user.name,
      updatedAt: new Date().toISOString(),
    })
    .eq('id', params.id)
    .select('userId, userName')
    .maybeSingle()
  if (error) {
    console.error('PATCH /api/data-requests', error)
    return NextResponse.json({ error: 'Could not save' }, { status: 500 })
  }
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await logAccess(user, { action: 'change', resource: 'data_requests', subjectId: data.userId, subjectName: data.userName, venue: null, detail: parsed.data.status })
  return NextResponse.json({ ok: true })
}
