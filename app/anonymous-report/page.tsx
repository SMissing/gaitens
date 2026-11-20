import { requireAuth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { ReportForm } from '@/components/v2/quick/ReportForm'

export default async function AnonymousReportPage() {
  const user = await requireAuth()

  // Admins work reports from the Manage inbox
  if (user.role === 'admin') redirect('/manage/reports')

  // Figma: Report something (62:536)
  return (
    <ManageFrame
      title="Report something"
      closeHref="/dashboard"
      kicker="Quick actions"
      accent="rgb(var(--rgb-bassment-orchid))"
      subtitle="Goes privately to the management team."
    >
      <ReportForm userName={user.name} />
    </ManageFrame>
  )
}
