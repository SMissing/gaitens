import { requireAuth } from '@/lib/auth'
import { CalendarLayout } from '@/components/v2/calendar/CalendarLayout'
import { TimeOffSummary } from '@/components/v2/calendar/TimeOffSummary'

/** Figma: Calendar · Time off requests (50:174). */
export default async function HolidaysPage({ searchParams }: { searchParams: { all?: string } }) {
  const user = await requireAuth()
  return (
    <CalendarLayout>
      <TimeOffSummary user={user} limit={5} expanded={searchParams.all === '1'} moreHref="/holidays?all=1" lessHref="/holidays" />
    </CalendarLayout>
  )
}
