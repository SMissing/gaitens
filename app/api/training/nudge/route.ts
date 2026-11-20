import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { sendPushNotificationToUser } from '@/lib/push-notifications'

const nudgeSchema = z.object({ userId: z.string().uuid(), courseId: z.string().uuid() })

// POST - Manager nudges one person about one unfinished training module (Figma: Team training "Nudge")
export async function POST(request: NextRequest) {
  try {
    const manager = await requireManager()
    const { userId, courseId } = nudgeSchema.parse(await request.json())
    const supabase = createServerClient()
    const [{ data: course }, { data: person }] = await Promise.all([
      supabase.from('training_courses').select('title').eq('id', courseId).maybeSingle(),
      supabase.from('users').select('active').eq('id', userId).maybeSingle(),
    ])
    if (!course) return NextResponse.json({ error: 'Module not found' }, { status: 404 })
    // People who've left (account turned off) aren't chased for training
    if (!person?.active) return NextResponse.json({ error: 'That account is no longer active' }, { status: 400 })

    await sendPushNotificationToUser(
      userId,
      'Training reminder',
      `${manager.name.split(' ')[0]} asked you to finish "${course.title}".`,
      { url: `/training/module/${courseId}` }
    )
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    console.error('Error in POST /api/training/nudge:', error)
    return NextResponse.json({ error: 'Failed to send' }, { status: 500 })
  }
}
