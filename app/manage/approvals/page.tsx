import { requireManager } from '@/lib/auth'
import { getApprovals } from '@/lib/v2/approvals-data'
import { canApproveTimeOff } from '@/lib/v2/time-off-approver'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { ApprovalsList, ApprovalsTabs } from '@/components/v2/manage/ApprovalsPanel'

/** Figma: Manage · Approvals (63:565). Time off and badge requests in one place. */
export default async function ApprovalsPage({ searchParams }: { searchParams: { tab?: string } }) {
  const user = await requireManager()
  const [{ timeOff, badges }, canAct] = await Promise.all([getApprovals(), canApproveTimeOff(user)])
  const tab = searchParams.tab === 'badges' ? 'badges' : 'time-off'

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Approvals" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-violet))">
          <div className="mx-4 mb-[18px] lg:mx-8">
            <ApprovalsTabs tab={tab} basePath="/manage/approvals" counts={{ timeOff: timeOff.length, badges: badges.length }} />
          </div>
        </SubPageHeader>
        <div className="stagger-in flex flex-col gap-3 px-4 pb-10 lg:px-8">
          <ApprovalsList tab={tab} timeOff={timeOff} badges={badges} canAct={canAct} />
        </div>
      </div>
    </div>
  )
}
