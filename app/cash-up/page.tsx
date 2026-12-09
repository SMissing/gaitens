import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { cashUpVenuesFor, londonToday } from '@/lib/v2/cash-up'
import { getTills, isManagerRole, lastFloats } from '@/lib/v2/cash-up-data'
import { CashUpFlow } from '@/components/v2/cash-up/CashUpFlow'

export const dynamic = 'force-dynamic'

/** Cash up a till: managers and admins anywhere, staff at the venues ticked for them. */
export default async function CashUpPage() {
  const user = await requireAuth()
  const venues = cashUpVenuesFor(user)
  if (venues.length === 0) redirect('/you')
  const tills = (await getTills()).filter(t => (venues as string[]).includes(t.venue))
  const floats = await lastFloats(tills.map(t => t.id))
  const isManager = isManagerRole(user.role)

  return (
    <CashUpFlow
      userId={user.id}
      venues={venues}
      tills={tills}
      lastFloats={floats}
      isManager={isManager}
      today={londonToday(new Date())}
      exitHref={isManager ? '/manage' : '/you'}
    />
  )
}
