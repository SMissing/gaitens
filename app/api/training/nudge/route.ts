import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { sendPushNotificationToUser } from '@/lib/push-notifications'

const nudgeSchema = z.object({
  userId: z.string().uuid(),
  /** Left out to remind them about all their unfinished required training */
  courseId: z.string().uuid().optional(),
  /** How many required modules they have left, for the general reminder */
  outstanding: z.number().int().positive().optional(),
})

// POST - Manager nudges one person about one unfinished training module, or all of them (Figma: Team training "Nudge")
export async function POST(request: NextRequest) {
  try {
    const manager = await requireManager()
    const { userId, courseId, outstanding } = nudgeSchema.parse(await request.json())
    const supabase = createServerClient()
    const [{ data: course }, { data: person }] = await Promise.all([
      courseId
        ? supabase.from('training_courses').select('title').eq('id', courseId).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase.from('users').select('active').eq('id', userId).maybeSingle(),
    ])
    if (courseId && !course) return NextResponse.json({ error: 'Module not found' }, { status: 404 })
    // People who've left (account turned off) aren't chased for training
    if (!person?.active) return NextResponse.json({ error: 'That account is no longer active' }, { status: 400 })

    const first = manager.name.split(' ')[0]
    const what = outstanding ? `${outstanding} training module${outstanding === 1 ? '' : 's'}` : 'your training'
    await sendPushNotificationToUser(
      userId,
      'Training reminder',
      course ? `${first} asked you to finish "${course.title}".` : `${first} asked you to finish ${what}.`,
      { url: course ? `/training/module/${courseId}` : '/training' }
    )
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    console.error('Error in POST /api/training/nudge:', error)
    return NextResponse.json({ error: 'Failed to send' }, { status: 500 })
  }
}
