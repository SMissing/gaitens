'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Avatar, GridIcon } from '@/components/v2/ui/primitives'
import { TABS, isTabActive } from './nav'

/** Figma: Tab bar (96:1859). Home, Calendar, Quick actions (centre), Learn, You. Phone only. */
export function TabBar({ userName, onQuickActions }: { userName: string; onQuickActions: () => void }) {
  const pathname = usePathname() ?? ''
  const [home, calendar, learn, you] = TABS

  const iconLink = (tab: (typeof TABS)[number]) => {
    const active = isTabActive(tab, pathname)
    const Icon = tab.icon
    return (
      <Link
        href={tab.phoneHref ?? tab.href}
        aria-label={tab.label}
        aria-current={active ? 'page' : undefined}
        className="flex size-11 items-center justify-center"
      >
        <Icon className={cn('size-[26px]', active ? 'text-gl-fg' : 'text-gl-subtle')} strokeWidth={active ? 2.4 : 1.8} />
      </Link>
    )
  }

  const youActive = isTabActive(you, pathname)

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 flex items-center print:hidden justify-between border-t border-gl-hairline bg-gl-ink/[0.88] px-6 pb-[max(env(safe-area-inset-bottom),12px)] pt-2 backdrop-blur-md lg:hidden"
    >
      {iconLink(home)}
      {iconLink(calendar)}
      <button
        type="button"
        onClick={onQuickActions}
        aria-label="Quick actions"
        className="flex h-[34px] w-[46px] items-center justify-center rounded-xl bg-gl-fg text-gl-ink"
      >
        <GridIcon />
      </button>
      {iconLink(learn)}
      <Link
        href={you.href}
        aria-label={you.label}
        aria-current={youActive ? 'page' : undefined}
        className="flex size-11 items-center justify-center"
      >
        <span className={cn('rounded-full p-0.5', youActive && 'ring-2 ring-gl-fg')}>
          <Avatar name={userName} className="size-[26px] text-[9px]" />
        </span>
      </Link>
    </nav>
  )
}
