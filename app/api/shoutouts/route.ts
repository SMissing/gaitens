import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { sendPushNotificationToUser } from '@/lib/push-notifications'
import { SHOUTOUT_REASONS } from '@/lib/v2/shoutout-reasons'

const shoutoutSchema = z.object({
  toUserId: z.string().uuid(),
  reason: z.enum(SHOUTOUT_REASONS).nullable().optional(),
  message: z.string().trim().min(1, 'Say a few words').max(500, 'Keep it under 500 characters'),
})

// POST - Give someone a shout-out. shoutouts has RLS with no policies, so it is service-role only.
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const { toUserId, reason, message } = shoutoutSchema.parse(await request.json())
    if (toUserId === user.id) {
      return NextResponse.json({ error: 'You can’t give yourself a shout-out' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { data: recipient } = await supabase
      .from('users')
      .select('id, name')
      .eq('id', toUserId)
      .eq('active', true)
      .maybeSingle()
    if (!recipient) {
      return NextResponse.json({ error: 'That person isn’t on the team' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('shoutouts')
      .insert({ fromUserId: user.id, toUserId, reason: reason ?? null, message })
      .select()
      .single()
    if (error) throw error

    // Best effort: a failed push shouldn't fail the shout-out
    await sendPushNotificationToUser(toUserId, `Shout-out from ${user.name.split(' ')[0]}`, message, {
      url: '/shoutouts',
    }).catch(() => {})

    return NextResponse.json({ shoutout: data }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in POST /api/shoutouts:', error)
    return NextResponse.json({ error: 'Failed to send shout-out' }, { status: 500 })
  }
}
