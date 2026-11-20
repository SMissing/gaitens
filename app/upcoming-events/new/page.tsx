import { requireManager } from '@/lib/auth'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { EventEditor } from '@/components/v2/calendar/EventEditor'

/** Figma: Manage · Add event (73:1234). */
export default async function NewEventPage() {
  await requireManager()
  return (
    <ManageFrame title="New event" closeHref="/upcoming-events">
      <EventEditor />
    </ManageFrame>
  )
}
