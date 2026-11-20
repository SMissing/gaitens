import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { canWorkFixes } from '@/lib/v2/fixes'
import { getFixRequests } from '@/lib/v2/fixes-data'
import { todayKey } from '@/lib/v2/time-off'
import { MaintenanceLayout } from '@/components/v2/maintenance/MaintenanceLayout'
import { RotaPanel } from '@/components/v2/calendar/RotaPanel'

/**
 * The maintenance rota inside the Maintenance section, so maintenance-only accounts (which can't
 * open the Calendar tab's Time off and Events) stay on their own screens. Same panel as /rota.
 */
export default async function MaintenanceRotaPage({ searchParams }: { searchParams: { day?: string } }) {
  const user = await requireAuth()
  if (!canWorkFixes(user)) redirect('/rota')
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.day ?? '') ? searchParams.day! : todayKey()
  const open = await getFixRequests({ status: 'open' })

  return (
    <MaintenanceLayout openRequests={open.length} showBack={user.role !== 'maintenance'}>
      <RotaPanel user={user} day={day} basePath="/maintenance/rota" />
    </MaintenanceLayout>
  )
}
