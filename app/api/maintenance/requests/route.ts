import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { sendPushNotificationToUser } from '@/lib/push-notifications'

const requestSchema = z.object({
  title: z.string().trim().min(1, 'Say what needs fixing').max(200),
  venue: z.string().trim().max(60).nullable().optional(),
  spot: z.string().trim().max(200).nullable().optional(),
  urgency: z.enum(['low', 'week', 'urgent']),
  photoUrl: z.string().url().nullable().optional(),
})

// POST - Anyone can log a fault for the maintenance team
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const body = requestSchema.parse(await request.json())
    const supabase = createAdminClient()

    const { data, error } = await supabase
      .from('maintenance_requests')
      .insert({
        title: body.title,
        venue: body.venue || null,
        spot: body.spot || null,
        urgency: body.urgency,
        photoUrl: body.photoUrl || null,
        requestedBy: user.id,
      })
      .select()
      .single()
    if (error) throw error

    // The maintenance team hears about every fault; managers only about urgent ones
    const roles = body.urgency === 'urgent' ? 'maintenance,manager,admin' : 'maintenance'
    const { data: team } = await supabase
      .from('users')
      .select('id')
      .eq('active', true)
      .or(`role.in.(${roles}),isMaintenance.eq.true`)
    const where = [body.venue, body.spot].filter(Boolean).join(', ')
    await Promise.all(
      (team ?? [])
        .filter(t => t.id !== user.id)
        .map(t =>
          sendPushNotificationToUser(
            t.id,
            body.urgency === 'urgent' ? `Urgent fix: ${body.title}` : `New fix: ${body.title}`,
            where ? `${where}. Logged by ${user.name.split(' ')[0]}.` : `Logged by ${user.name.split(' ')[0]}.`,
            { url: '/maintenance/requests' }
          ).catch(() => {})
        )
    )

    return NextResponse.json({ request: data }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in POST /api/maintenance/requests:', error)
    return NextResponse.json({ error: 'Failed to send the request' }, { status: 500 })
  }
}
