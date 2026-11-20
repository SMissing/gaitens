import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { sendPushNotificationToUser } from '@/lib/push-notifications'
import { canWorkFixes } from '@/lib/v2/fixes'

const patchSchema = z.object({
  status: z.enum(['open', 'booked', 'done']).optional(),
  bookedFor: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
})

// PATCH - Maintenance team and managers book, note and close requests
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth()
    if (!canWorkFixes(user)) {
      return NextResponse.json({ error: 'Only the maintenance team can update requests' }, { status: 403 })
    }
    const body = patchSchema.parse(await request.json())
    const update: Record<string, unknown> = { updatedAt: new Date().toISOString(), updatedBy: user.id }
    if (body.status) {
      update.status = body.status
      update.doneAt = body.status === 'done' ? new Date().toISOString() : null
    }
    if (body.bookedFor !== undefined) update.bookedFor = body.bookedFor
    if (body.notes !== undefined) update.notes = body.notes || null

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('maintenance_requests')
      .update(update)
      .eq('id', params.id)
      .select()
      .maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    // Let whoever reported it know it's sorted
    if (body.status === 'done' && data.requestedBy !== user.id) {
      await sendPushNotificationToUser(data.requestedBy, 'Fixed', `${data.title} has been sorted.`, { url: '/fix' }).catch(
        () => {}
      )
    }

    return NextResponse.json({ request: data })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in PATCH /api/maintenance/requests/[id]:', error)
    return NextResponse.json({ error: 'Failed to update the request' }, { status: 500 })
  }
}
