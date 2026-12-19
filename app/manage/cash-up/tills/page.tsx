import { requireManager } from '@/lib/auth'
import { getTills } from '@/lib/v2/cash-up-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { TillsEditor } from '@/components/v2/cash-up/TillsEditor'

export const dynamic = 'force-dynamic'

/** Manage › Cash-up reports › Tills: each venue's tills, picked at the start of a cash up. */
export default async function TillsPage() {
  await requireManager()
  const tills = await getTills({ includeRetired: true })

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Tills" backHref="/manage/cash-up" backLabel="Back to cash ups" accent="rgb(var(--rgb-bassment-violet))" compact>
          <p className="-mt-3 px-5 pb-3 text-[15px] text-gl-muted lg:px-8">
            The tills at each venue. Staff pick one at the start of every cash up. Retire a till rather than lose its history.
          </p>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <TillsEditor tills={tills} />
        </div>
      </div>
    </div>
  )
}
