import { requireAuth } from '@/lib/auth'
import { getFixRequests } from '@/lib/v2/fixes-data'
import { canWorkFixes } from '@/lib/v2/fixes'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { FixForm } from '@/components/v2/fixes/FixForm'
import { FixList } from '@/components/v2/fixes/FixList'

/** Figma: Request a fix (127:1571), plus the requests you've sent. */
export default async function RequestFixPage() {
  const user = await requireAuth()
  const mine = await getFixRequests({ requestedBy: user.id, limit: 10 })

  return (
    <ManageFrame
      title="Request a fix"
      closeHref="/dashboard"
      kicker="Quick actions"
      accent="rgb(var(--rgb-bassment-aurora))"
      subtitle="Goes straight to the maintenance team."
    >
      <FixForm />
      {mine.length > 0 && (
        <section className="pt-8">
          <h2 className="pb-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">Your requests</h2>
          <FixList fixes={mine} canWork={canWorkFixes(user)} empty="" />
        </section>
      )}
    </ManageFrame>
  )
}
