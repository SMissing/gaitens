import { requireManager } from '@/lib/auth'
import { allowedCreateRoles } from '@/lib/staff-permissions'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { StaffEditor } from '@/components/v2/manage/StaffEditor'

export default async function NewStaffPage() {
  const viewer = await requireManager()
  return (
    <ManageFrame title="Add staff" closeHref="/manage/staff">
      <StaffEditor roles={allowedCreateRoles(viewer.role)} canSeeCode />
    </ManageFrame>
  )
}
