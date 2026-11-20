import { notFound } from 'next/navigation'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { UpcomingEvent } from '@/types/database'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { EventEditor } from '@/components/v2/calendar/EventEditor'

export default async function EditEventPage({ params }: { params: { id: string } }) {
  await requireManager()
  const { data } = await createServerClient().from('upcoming_events').select('*').eq('id', params.id).maybeSingle()
  if (!data) notFound()

  return (
    <ManageFrame title="Edit event" closeHref={`/upcoming-events/${params.id}`}>
      <EventEditor event={data as UpcomingEvent} />
    </ManageFrame>
  )
}
