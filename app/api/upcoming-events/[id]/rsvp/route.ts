import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'

const rsvpSchema = z.object({
  status: z.enum(['going', 'maybe', 'not_going']).nullable(),
})

// PUT - Set (or clear with status: null) the current user's RSVP for an event.
// event_rsvps has RLS with no policies, so it is only reachable with the service role here.
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuth()
    const { status } = rsvpSchema.parse(await request.json())
    const supabase = createAdminClient()

    const { data: event, error: eventError } = await supabase
      .from('upcoming_events')
      .select('id, eventDate, rsvpEnabled')
      .eq('id', params.id)
      .maybeSingle()

    if (eventError || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }
    if (!event.rsvpEnabled) {
      return NextResponse.json({ error: 'This event does not take RSVPs' }, { status: 400 })
    }
    if (event.eventDate < new Date().toISOString().split('T')[0]) {
      return NextResponse.json({ error: 'This event has already happened' }, { status: 400 })
    }

    if (status === null) {
      const { error } = await supabase
        .from('event_rsvps')
        .delete()
        .eq('eventId', params.id)
        .eq('userId', user.id)
      if (error) throw error
      return NextResponse.json({ status: null })
    }

    const { error } = await supabase
      .from('event_rsvps')
      .upsert(
        { eventId: params.id, userId: user.id, status, updatedAt: new Date().toISOString() },
        { onConflict: 'eventId,userId' }
      )
    if (error) throw error

    return NextResponse.json({ status })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 })
    }
    console.error('Error in PUT /api/upcoming-events/[id]/rsvp:', error)
    return NextResponse.json({ error: 'Failed to save RSVP' }, { status: 500 })
  }
}
