import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { formatMs, shiftWorkedMs } from '@/lib/maintenance-hours'
import { getMyShifts, getTodaysJobs } from '@/lib/v2/maintenance-data'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { ClockOutForm } from '@/components/v2/maintenance/ClockOutForm'

/** Figma: Clock out (126:1826). */
export default async function ClockOutPage() {
  const user = await requireAuth()
  const [{ openShift }, { jobs }] = await Promise.all([getMyShifts(user, 1), getTodaysJobs()])
  if (!openShift) redirect('/maintenance')

  return (
    <ManageFrame
      title="Clock out"
      closeHref="/maintenance"
      kicker="Maintenance"
      accent="rgb(var(--rgb-bassment-aurora))"
      subtitle={`${formatMs(shiftWorkedMs(openShift))} on shift`}
    >
      <ClockOutForm jobs={jobs} />
    </ManageFrame>
  )
}
