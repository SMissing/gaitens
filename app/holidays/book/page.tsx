import { requireAuth } from '@/lib/auth'
import { CalendarLayout } from '@/components/v2/calendar/CalendarLayout'
import { TimeOffCalendar } from '@/components/v2/calendar/TimeOffCalendar'

/** Figma: Calendar · Time off calendar (118:2127) and manager day (118:2431). */
export default async function BookTimeOffPage({ searchParams }: { searchParams: { mode?: string } }) {
  const user = await requireAuth()
  return (
    <CalendarLayout wide subtitle="Time off  ·  see how busy each day is before you book">
      <TimeOffCalendar role={user.role} initialMode={searchParams.mode === 'manage' ? 'manage' : searchParams.mode === 'add' ? 'add' : 'book'} />
    </CalendarLayout>
  )
}
