import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Flame, Star } from 'lucide-react'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs'
import { FilterChips } from '@/components/v2/ui/FilterChips'

const LEARN_TABS = [
  { label: 'Training', href: '/training', match: ['/training'] },
  { label: 'Badges', href: '/achievements' },
  { label: 'Play', href: '/games' },
]

/** Streak and XP chips (Figma: Learn header, 96:1960). */
export function LearnChips({ streak, xp }: { streak?: number; xp: number }) {
  return (
    <div className="flex items-center gap-2">
      {streak != null && streak > 0 && (
        <span className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-surface px-3 py-1.5 text-[13px] font-semibold text-gl-fg">
          <Flame className="size-4 text-[#FF7A45]" />
          {streak}
        </span>
      )}
      <span className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-surface px-3 py-1.5 text-[13px] font-semibold text-gl-fg">
        <Star className="size-4 text-gl-yellow" strokeWidth={2.4} />
        {new Intl.NumberFormat('en-GB').format(xp)}
      </span>
    </div>
  )
}

/**
 * Learn tab frame. Cyan accent; Training also gets Path / Courses chips.
 * Pass `desktop` to swap the phone body for the wide layout at lg (Figma: Desktop · Learn 113:2340).
 */
export function LearnLayout({
  streak,
  xp,
  showTrainingChips = false,
  desktop,
  children,
}: {
  streak?: number
  xp: number
  showTrainingChips?: boolean
  desktop?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="learn" />
      <div className={cn('relative mx-auto w-full max-w-[720px]', desktop && 'lg:mx-0 lg:max-w-none')}>
        <SubPageHeader
          title="Learn"
          accent="rgb(var(--rgb-spirits-cyan))"
          subtitle="Training, badges and games"
          action={<LearnChips streak={streak} xp={xp} />}
        >
          <div className={cn('flex flex-col gap-3.5 px-4 pb-[18px] lg:px-8', desktop && 'lg:max-w-[460px]')}>
            <SegmentedTabs tabs={LEARN_TABS} />
            {showTrainingChips && (
              <FilterChips
                chips={[
                  { label: 'Path', href: '/training' },
                  { label: 'Courses', href: '/training/courses' },
                ]}
              />
            )}
          </div>
        </SubPageHeader>
        <div className={cn('px-4 pb-10 lg:px-8', desktop && 'lg:hidden')}>{children}</div>
        {desktop && <div className="hidden lg:block">{desktop}</div>}
      </div>
    </div>
  )
}
