import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireManager } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { meetingFields } from '@/lib/v2/meeting-schema'

const patchSchema = z.object({
  ...meetingFields,
  title: meetingFields.title.optional(),
  startsAt: meetingFields.startsAt.optional(),
  agenda: meetingFields.agenda.optional(),
  attendeeIds: meetingFields.attendeeIds.optional(),
  minutes: z.string().max(20000).nullable().optional(),
  /** Who turned up; everyone else on the list is marked as not attended */
  attendedIds: z.array(z.string().uuid()).optional(),
})

// PATCH - Edit a meeting, its invite list, the register or the minutes (managers and admins)
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireManager()
    const body = patchSchema.parse(await request.json())
    const supabase = createAdminClient()

    const update: Record<string, unknown> = { updatedAt: new Date().toISOString() }
    for (const key of ['title', 'startsAt', 'durationMinutes', 'location', 'agenda'] as const) {
      if (body[key] !== undefined) update[key] = body[key]
    }
    if (body.minutes !== undefined) {
      update.minutes = body.minutes?.trim() || null
      update.minutesBy = user.id
      update.minutesAt = new Date().toISOString()
    }
    const { data, error } = await supabase.from('team_meetings').update(update).eq('id', params.id).select().maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Meeting not found' }, { status: 404 })

    if (body.attendeeIds) {
      const wanted = new Set(body.attendeeIds)
      const { data: current } = await supabase.from('team_meeting_attendees').select('userId').eq('meetingId', params.id)
      const have = new Set((current ?? []).map(r => r.userId))
      const remove = Array.from(have).filter(id => !wanted.has(id))
      const add = Array.from(wanted).filter(id => !have.has(id))
      if (remove.length) await supabase.from('team_meeting_attendees').delete().eq('meetingId', params.id).in('userId', remove)
      if (add.length) await supabase.from('team_meeting_attendees').insert(add.map(userId => ({ meetingId: params.id, userId })))
    }
    if (body.attendedIds) {
      const attended = new Set(body.attendedIds)
      const { data: list } = await supabase.from('team_meeting_attendees').select('userId').eq('meetingId', params.id)
      await Promise.all(
        (list ?? []).map(r =>
          supabase.from('team_meeting_attendees').update({ attended: attended.has(r.userId) }).eq('meetingId', params.id).eq('userId', r.userId)
        )
      )
    }

    return NextResponse.json({ meeting: data })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error('Error in PATCH /api/team-meetings/[id]:', error)
    return NextResponse.json({ error: 'Failed to save the meeting' }, { status: 500 })
  }
}

// DELETE - Remove a meeting (attendees go with it)
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireManager()
    const { error } = await createAdminClient().from('team_meetings').delete().eq('id', params.id)
    if (error) throw error
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error in DELETE /api/team-meetings/[id]:', error)
    return NextResponse.json({ error: 'Failed to delete the meeting' }, { status: 500 })
  }
}
