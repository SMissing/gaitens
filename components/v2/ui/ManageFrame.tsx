import Link from 'next/link'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { HeaderAtmosphere } from './HeaderAtmosphere'
import { SubPageHeader } from './SubPageHeader'

/**
 * Frame for manager forms (Figma: Add event 73:1234): "Manage" kicker, close button,
 * big title with the violet Manage accent.
 */
export function ManageFrame({
  title,
  closeHref,
  kicker = 'Manage',
  accent = 'rgb(var(--rgb-bassment-violet))',
  subtitle,
  variant = 'calendar',
  children,
}: {
  title: string
  closeHref: string
  kicker?: string
  /** Title shadow colour; defaults to the violet Manage accent */
  accent?: string
  subtitle?: string
  variant?: 'home' | 'calendar'
  children: ReactNode
}) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant={variant} />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title={title}
          kicker={kicker}
          accent={accent}
          compact={title.length > 12}
          action={
            <Link
              href={closeHref}
              aria-label="Close"
              className="flex size-9 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg transition-colors hover:bg-gl-raised"
            >
              <X className="size-[18px]" />
            </Link>
          }
        >
          {subtitle && <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">{subtitle}</p>}
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">{children}</div>
      </div>
    </div>
  )
}
