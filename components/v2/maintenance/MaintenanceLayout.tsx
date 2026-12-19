import Link from 'next/link'
import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs'

/** Figma: Maintenance (125:1641, 126:1507, 126:1625). Green accent; Today / Requests / Shifts / Rota. */
export function MaintenanceLayout({
  openRequests,
  showBack = true,
  below,
  children,
}: {
  openRequests?: number
  /** Maintenance-only accounts land here, so there's nowhere to go back to */
  showBack?: boolean
  below?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Maintenance"
          backHref={showBack ? '/dashboard' : undefined}
          backLabel="Back to Home"
          accent="rgb(var(--rgb-bassment-aurora))"
          action={
            <Link href="/fix" className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
              <Plus className="size-4" />
              Log a fault
            </Link>
          }
        >
          <div className="flex flex-col gap-3.5 px-4 pb-[18px] lg:px-8">
            <SegmentedTabs
              tabs={[
                // Today is /maintenance itself, so it must not light up on the pages under it
                { label: 'Today', href: '/maintenance', exact: true },
                { label: openRequests ? `Requests ${openRequests}` : 'Requests', href: '/maintenance/requests' },
                { label: 'Shifts', href: '/maintenance/shifts' },
                { label: 'Rota', href: '/maintenance/rota' },
              ]}
            />
            {below}
          </div>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">{children}</div>
      </div>
    </div>
  )
}
