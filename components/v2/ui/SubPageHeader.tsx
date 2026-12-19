import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Header for screens inside a tab (Figma: News 62:372–62:378): round back button,
 * optional action on the right, big Roboto Condensed title with the tab accent shadow.
 * Pass the accent as an rgb() value via `accent` (defaults to the Home magenta).
 */
export function SubPageHeader({
  title,
  backHref,
  backLabel = 'Back',
  action,
  accent,
  kicker,
  compact = false,
  subtitle,
  titleAside,
  titleClassName,
  children,
}: {
  title: string
  /** Omit on a tab's root screen (no back button) */
  backHref?: string
  backLabel?: string
  action?: ReactNode
  accent?: string
  /** Small line above the title, e.g. "Manage" */
  kicker?: string
  /** Smaller title for long names (Figma: Employee of the Month, 32px) */
  compact?: boolean
  /** Desktop only: line under the title, and the title grows to the 80px tab size (Figma 112:1761) */
  subtitle?: string
  /** Sits beside the title, e.g. venue stickers or streak chips */
  titleAside?: ReactNode
  /** Overrides the title size classes, e.g. Figma's 46px compliance titles */
  titleClassName?: string
  /** Rendered under the title (tabs, filters) */
  children?: ReactNode
}) {
  return (
    <header className="relative">
      {backHref || action ? (
        <div className="flex min-h-[46px] items-center justify-between px-4 pb-2.5 pt-[max(env(safe-area-inset-top),16px)] lg:px-8 lg:pt-8">
          {backHref ? (
            <Link
              href={backHref}
              aria-label={backLabel}
              className="flex size-9 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg transition-colors hover:bg-gl-raised"
            >
              <ArrowLeft className="size-[18px]" strokeWidth={2.2} />
            </Link>
          ) : (
            <span />
          )}
          {action}
        </div>
      ) : (
        <div className="pt-[max(calc(env(safe-area-inset-top)+8px),24px)] lg:pt-10" />
      )}
      <div className="px-5 pb-4 lg:px-8">
        {kicker && <p className="text-xs text-gl-subtle">{kicker}</p>}
        <div className="flex items-start gap-4">
          <h1
            className={cn(
              'title-shadow min-w-0 font-display font-black uppercase tracking-[-0.01em] text-gl-fg',
              titleClassName
                ? titleClassName
                : compact
                ? 'text-[32px] leading-9 lg:text-5xl lg:leading-[52px]'
                : subtitle
                  ? 'text-[58px] leading-[55px] lg:title-shadow-lg lg:text-[80px] lg:leading-[76px]'
                  : 'text-[58px] leading-[55px] lg:title-shadow-lg lg:text-[72px] lg:leading-[70px]'
            )}
            style={accent ? ({ '--title-shadow': accent } as CSSProperties) : undefined}
          >
            {title}
          </h1>
          {titleAside}
        </div>
        {subtitle && <p className="mt-2 hidden text-base text-gl-muted lg:block">{subtitle}</p>}
      </div>
      {children}
    </header>
  )
}
