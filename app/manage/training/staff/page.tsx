import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { getCompletions } from '@/lib/v2/training-completions'
import { getTrainingCounts } from '@/lib/v2/training-record'
import type { UserRole } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { StaffDirectory, type StaffRow } from '@/components/v2/manage/StaffDirectory'

/** Pick a person to open their printable training record. */
export default async function TrainingRecordsPage() {
  await requireManager()
  const [{ data }, completions] = await Promise.all([
    createServerClient()
      .from('users')
      .select('id, name, role, site, active, isMaintenance')
      .eq('active', true) // people who've left aren't chased for training
      .in('role', ['staff', 'manager', 'admin'])
      .order('name'),
    getCompletions(),
  ])
  const staff = (data ?? []) as (StaffRow & { role: UserRole })[]
  const notes = await getTrainingCounts(staff, completions)

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="learn" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Training records" backHref="/manage/training" backLabel="Back to Team training" accent="rgb(var(--rgb-bassment-violet))" compact>
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">Choose someone to see and print their training record.</p>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <StaffDirectory staff={staff} hrefBase="/manage/training/staff" notes={notes} />
        </div>
      </div>
    </div>
  )
}
