import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { allowedCreateRoles, canModifyTargetUser, canViewTargetStaffCode } from '@/lib/staff-permissions'
import type { UserRole } from '@/types/database'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { StaffEditor, type EditableStaff } from '@/components/v2/manage/StaffEditor'

/** Figma: Edit staff (127:1711). Same permission rules as /api/staff/[id]. */
export default async function EditStaffPage({ params }: { params: { id: string } }) {
  const viewer = await requireManager()
  const { data } = await createServerClient()
    .from('users')
    .select('id, name, role, site, staffCode, active, isMaintenance, approvesTimeOff, cashUpVenues, createdAt')
    .eq('id', params.id)
    .maybeSingle()
  if (!data) notFound()
  const target = data as EditableStaff
  if (!canModifyTargetUser(viewer.role, target.role)) redirect('/manage/staff')

  const canSeeCode = canViewTargetStaffCode(viewer.role, target.role)
  return (
    <ManageFrame title="Edit staff" closeHref="/manage/staff" variant="calendar">
      <Link
        href={`/manage/training/staff/${target.id}`}
        className="mb-4 flex items-center justify-between rounded-[14px] border border-gl-hairline bg-gl-surface px-4 py-3 text-[15px] font-semibold text-gl-fg hover:bg-gl-raised"
      >
        Training record
        <span className="text-sm font-medium text-gl-muted">View and print</span>
      </Link>
      <StaffEditor
        staff={{ ...target, staffCode: canSeeCode ? target.staffCode : null }}
        roles={allowedCreateRoles(viewer.role as UserRole)}
        canSeeCode={canSeeCode}
        canSetApprover={viewer.role === 'admin'}
      />
    </ManageFrame>
  )
}
