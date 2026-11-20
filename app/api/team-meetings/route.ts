import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireManager } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { sendPushNotificationToUser } from '@/lib/push-notifications'
import { meetingFields } from '@/lib/v2/meeting-schema'

// POST - Create a team meeting and invite people (managers and admins)
export async function POST(request: NextRequest) {
  try {
    const user = await requireManager()
    const body = z.object(meetingFields).parse(await request.json())
    const supabase = createAdminClient()

    const { data: meeting, error } = await supabase
      .from('team_meetings')
      .insert({
        title: body.title,
        startsAt: body.startsAt,
        durationMinutes: body.durationMinutes ?? null,
        location: body.location || null,
        agenda: body.agenda,
        createdBy: user.id,
      })
      .select()
      .single()
    if (error) throw error

    const attendees = Array.from(new Set(body.attendeeIds))
    if (attendees.length) {
      const { error: attErr } = await supabase
        .from('team_meeting_attendees')
        .insert(attendees.map(userId => ({ meetingId: meeting.id, userId })))
      if (attErr) throw attErr
    }

    const when = new Date(body.startsAt).toLocaleString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/London',
    })
    await Promise.all(
      attendees
        .filter(id => id !== user.id)
        .map(id =>
          sendPushNotificationToUser(id, `Meeting: ${body.title}`, `${when}${body.location ? `, ${body.location}` : ''}`, {
            url: `/meetings/${meeting.id}`,
          }).catch(() => {})
        )
    )

    return NextResponse.json({ meeting }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error('Error in POST /api/team-meetings:', error)
    return NextResponse.json({ error: 'Failed to create the meeting' }, { status: 500 })
  }
}
