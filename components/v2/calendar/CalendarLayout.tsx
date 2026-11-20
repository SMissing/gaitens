import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs'

const CALENDAR_TABS = [
  { label: 'Time off', href: '/holidays' },
  { label: 'Events', href: '/upcoming-events', match: ['/upcoming-events', '/past-events'] },
  { label: 'Rota', href: '/rota' },
]

/**
 * Calendar tab frame (Figma: Events 96:1872, Rota 66:669, Time off 118:2127). Orchid accent.
 * Pass `desktop` to swap the phone body for a wide layout at lg (Figma: Desktop · Calendar 113:2083);
 * `wide` keeps the phone body but lets it use the full width (Desktop · Time off 118:2795).
 */
export function CalendarLayout({
  action,
  filters,
  subtitle = 'Events, your shifts and time off',
  desktop,
  wide = false,
  children,
}: {
  action?: ReactNode
  /** Row under the tabs, e.g. Upcoming / Past chips */
  filters?: ReactNode
  subtitle?: string
  desktop?: ReactNode
  wide?: boolean
  children: ReactNode
}) {
  const fullWidth = Boolean(desktop) || wide
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className={cn('relative mx-auto w-full max-w-[720px]', fullWidth && 'lg:mx-0 lg:max-w-none')}>
        <SubPageHeader title="Calendar" action={action} subtitle={subtitle} accent="rgb(var(--rgb-bassment-orchid))">
          <div className={cn('flex flex-col gap-3.5 px-4 pb-[18px] lg:px-8', desktop && 'lg:hidden', wide && 'lg:max-w-[460px]')}>
            <SegmentedTabs tabs={CALENDAR_TABS} />
            {filters}
          </div>
        </SubPageHeader>
        <div className={cn('px-4 pb-10 lg:px-8', desktop && 'lg:hidden')}>{children}</div>
        {desktop && <div className="hidden lg:block">{desktop}</div>}
      </div>
    </div>
  )
}
