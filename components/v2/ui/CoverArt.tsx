import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { coverFor } from '@/lib/v2/covers'

/** Gradient panel with a soft glow in the top right (Figma: blog cover 70:828, post hero 70:881). */
export function CoverArt({
  seed,
  className,
  children,
}: {
  seed: string
  className?: string
  children?: ReactNode
}) {
  const { gradient, glow } = coverFor(seed)
  return (
    <div className={cn('relative overflow-hidden', className)} style={{ backgroundImage: gradient }}>
      <span
        aria-hidden
        className="absolute right-[-20%] top-[-40%] aspect-square w-[75%] rounded-full opacity-50 blur-[40px]"
        style={{ backgroundColor: glow }}
      />
      {children}
    </div>
  )
}
