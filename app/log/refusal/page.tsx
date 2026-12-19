import { requireAuth } from '@/lib/auth'
import { refusalVenueOf } from '@/lib/v2/refusals'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { RefusalForm } from '@/components/v2/refusals/RefusalForm'

export const metadata = { title: 'Log a refusal' }

/** Figma: Log a refusal (136:367), opened from Quick actions. Every account can log one. */
export default async function LogRefusalPage() {
  const user = await requireAuth()

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Log a refusal"
          backHref="/dashboard"
          backLabel="Back to Home"
          accent="rgb(var(--rgb-bassment-violet))"
          titleClassName="text-[46px] leading-[43px]"
        />
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <RefusalForm homeVenue={refusalVenueOf(user.site)} />
        </div>
      </div>
    </div>
  )
}
