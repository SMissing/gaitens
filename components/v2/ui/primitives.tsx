import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * Card surface: #161616, 18 radius, no outline (Figma 141:74 polish: cards that sit on a different
 * fill drop the hairline). The 1px border stays transparent so hover and status outlines still work,
 * and inside a sheet it shows again (globals.css .gl-card).
 */
export function Surface({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn('gl-card relative overflow-hidden rounded-[18px] bg-gl-surface', className)}
      {...props}
    />
  )
}

/** Kicker above a section: Roboto Condensed Bold 14, uppercase, 10% tracking, in an accent colour. */
export function SectionLabel({
  children,
  className,
  aside,
  asideHref,
}: {
  children: ReactNode
  /** Text colour class for the kicker, e.g. text-gl-you */
  className?: string
  aside?: ReactNode
  asideHref?: string
}) {
  return (
    <div className="flex items-center justify-between pb-2.5">
      <h2 className={cn('font-display text-sm font-bold uppercase tracking-[0.1em]', className)}>{children}</h2>
      {aside != null &&
        (asideHref ? (
          <Link href={asideHref} className="text-sm font-medium text-gl-muted transition-colors hover:text-gl-fg">
            {aside}
          </Link>
        ) : (
          <span className="text-sm font-medium text-gl-muted">{aside}</span>
        ))}
    </div>
  )
}

/** Rounded tinted square holding an icon. Pass tint + icon colour classes via className. */
export function IconTile({
  children,
  className,
  size = 'md',
}: {
  children: ReactNode
  className?: string
  size?: 'md' | 'lg'
}) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center',
        size === 'md' ? 'size-9 rounded-[10px] [&_svg]:size-[18px]' : 'size-[46px] rounded-[14px] [&_svg]:size-[22px]',
        className
      )}
    >
      {children}
    </span>
  )
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

/** Plain initials avatar with the pink → violet gradient (Gaitens is one collective, no per-venue avatars). */
export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gl-you to-gl-manage font-semibold text-white',
        className
      )}
    >
      {initials(name)}
    </span>
  )
}

/** Thin progress track (Figma: 4px, #242424 track, rounded). */
export function ProgressBar({ percent, className }: { percent: number; className?: string }) {
  const clamped = Math.max(0, Math.min(100, percent))
  return (
    <div
      className="h-1 w-full overflow-hidden rounded-full bg-gl-raised"
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn('h-full rounded-[2px]', className)} style={{ width: `${clamped}%` }} />
    </div>
  )
}

/** The 2×2 rounded-square grid used for Quick actions. */
export function GridIcon({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('grid size-4 grid-cols-2 gap-1', className)}>
      {Array.from({ length: 4 }, (_, i) => (
        <span key={i} className="size-1.5 rounded-[1.8px] bg-current" />
      ))}
    </span>
  )
}
