import { requireAuth } from '@/lib/auth'
import { todayKey } from '@/lib/v2/time-off'
import { CalendarLayout } from '@/components/v2/calendar/CalendarLayout'
import { RotaPanel } from '@/components/v2/calendar/RotaPanel'

/** Figma: Calendar · Rota (66:669). */
export default async function RotaPage({ searchParams }: { searchParams: { day?: string } }) {
  const user = await requireAuth()
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day ?? '') ? searchParams.day! : todayKey()
  return (
    <CalendarLayout>
      <RotaPanel user={user} day={day} basePath="/rota" />
    </CalendarLayout>
  )
}
