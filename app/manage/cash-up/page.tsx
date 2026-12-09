import Link from 'next/link'
import { Coins, Settings2 } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { QUICK_RANGES, isDateKey, isVenue, londonToday, quickRange, type QuickRange, type Venue } from '@/lib/v2/cash-up'
import { getCashUpReport } from '@/lib/v2/cash-up-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { CashUpReport } from '@/components/v2/cash-up/CashUpReport'

export const dynamic = 'force-dynamic'

/** Manage › Cash-up reports: managers and admins see what each venue is up or down over a period. */
export default async function CashUpReportsPage({ searchParams }: { searchParams: { venue?: string; range?: string; from?: string; to?: string } }) {
  const user = await requireManager()
  const today = londonToday(new Date())
  const venue: Venue | 'all' = isVenue(searchParams.venue) ? searchParams.venue : 'all'
  const quick = QUICK_RANGES.some(r => r.key === searchParams.range) ? (searchParams.range as QuickRange) : null
  const custom = searchParams.range === 'custom'

  let { from, to } = quickRange(quick ?? 'this-week', today)
  if (custom) {
    if (isDateKey(searchParams.from)) from = searchParams.from
    if (isDateKey(searchParams.to)) to = searchParams.to
    if (from > to) [from, to] = [to, from]
  }
  const report = await getCashUpReport({ venue, from, to })

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px] lg:mx-0 lg:max-w-none">
        <SubPageHeader
          title="Cash ups"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          action={
            <div className="flex items-center gap-2">
              <Link href="/manage/cash-up/tills" className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-surface px-3.5 py-2 text-sm font-semibold text-gl-fg">
                <Settings2 className="size-4" /> Tills
              </Link>
              <Link href="/cash-up" className="flex items-center gap-1.5 rounded-full bg-gl-green px-3.5 py-2 text-sm font-semibold text-gl-ink">
                <Coins className="size-4" /> Cash up
              </Link>
            </div>
          }
        />
        <CashUpReport report={report} range={custom ? 'custom' : quick ?? 'this-week'} isAdmin={user.role === 'admin'} />
      </div>
    </div>
  )
}
