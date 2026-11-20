'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

/** Pill filters (Figma: Filter Chip 20:196). Each chip is a route. */
export function FilterChips({ chips }: { chips: { label: string; href: string }[] }) {
  const pathname = usePathname() ?? ''
  return (
    <nav aria-label="Filter" className="flex gap-2">
      {chips.map(chip => {
        const active = pathname === chip.href
        return (
          <Link
            key={chip.href}
            href={chip.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-full border px-3.5 py-[7px] text-[13px] font-semibold transition-colors',
              active
                ? 'border-transparent bg-gl-fg text-gl-ink'
                : 'border-gl-hairline bg-gl-surface text-gl-fg hover:bg-gl-raised'
            )}
          >
            {chip.label}
          </Link>
        )
      })}
    </nav>
  )
}
