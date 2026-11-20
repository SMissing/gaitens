'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export interface SegmentedTab {
  label: string
  href: string
  /** Other paths that should light this segment up */
  match?: string[]
  /** Only light up on exactly this path, not on pages under it (e.g. a section's index tab) */
  exact?: boolean
}

/** Pill switcher between a tab's sub-pages (Figma: News 62:380). Each segment is a route. */
export function SegmentedTabs({ tabs, className }: { tabs: SegmentedTab[]; className?: string }) {
  const pathname = usePathname() ?? ''

  return (
    <nav
      aria-label="Sections"
      className={cn('flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]', className)}
    >
      {tabs.map(tab => {
        const active = [tab.href, ...(tab.match ?? [])].some(p => pathname === p || (!tab.exact && pathname.startsWith(`${p}/`)))
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex flex-1 items-center justify-center rounded-[9px] py-2 text-sm font-semibold transition-colors',
              active ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted hover:text-gl-fg'
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
