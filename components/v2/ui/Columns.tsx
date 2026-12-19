import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Desktop tab layout (Figma: Desktop 112:1761): up to three 390-wide columns side by side.
 * Below lg it is one stack, so a page can render the same sections on phone and desktop.
 */
export function Columns({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'grid gap-6 px-4 pb-10 lg:grid-cols-[repeat(3,minmax(0,390px))] lg:items-start lg:gap-0 lg:px-[15px] [&>*]:lg:px-4',
        className
      )}
    >
      {children}
    </div>
  )
}

/** One column: its sections stacked with the phone spacing. */
export function Column({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('stagger-in flex min-w-0 flex-col gap-6', className)}>{children}</div>
}
