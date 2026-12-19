import Link from 'next/link'
import { Plus } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { StaffDirectory, type StaffRow } from '@/components/v2/manage/StaffDirectory'

/** Figma: Manage · Staff (73:865). Codes are never listed; they show on the edit screen. */
export default async function StaffPage() {
  await requireManager()
  const { data } = await createServerClient()
    .from('users')
    .select('id, name, role, site, active, isMaintenance')
    .order('name')
  const staff = (data ?? []) as StaffRow[]
  const active = staff.filter(s => s.active).length

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Staff"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          action={
            <Link href="/manage/staff/new" className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
              <Plus className="size-4" />
              Add
            </Link>
          }
        >
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">{active} people across all venues.</p>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <StaffDirectory staff={staff} />
        </div>
      </div>
    </div>
  )
}
