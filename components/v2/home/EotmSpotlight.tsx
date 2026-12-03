import Link from 'next/link'
import { Crown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EotmSpotlight as Spotlight } from '@/lib/v2/eotm-data'
import { Avatar } from '@/components/v2/ui/primitives'
import { EotmQuotes } from './EotmQuotes'

// Confetti falling behind the winners (as on the V1 dashboard card)
const CONFETTI = [
  { left: 6, delay: 0.0, size: 3, color: 'var(--spirits-cyan)', duration: 3.2 },
  { left: 16, delay: 1.1, size: 2, color: 'var(--spirits-magenta)', duration: 2.7 },
  { left: 27, delay: 0.5, size: 3, color: 'rgb(255 255 255 / 0.7)', duration: 3.5 },
  { left: 38, delay: 1.6, size: 2, color: 'var(--spirits-cyan)', duration: 2.9 },
  { left: 50, delay: 0.3, size: 3, color: 'var(--spirits-magenta)', duration: 3.1 },
  { left: 62, delay: 0.8, size: 2, color: 'var(--gaitens-yellow)', duration: 2.6 },
  { left: 73, delay: 1.4, size: 3, color: 'var(--spirits-cyan)', duration: 3.4 },
  { left: 84, delay: 0.1, size: 2, color: 'rgb(255 255 255 / 0.7)', duration: 2.8 },
  { left: 94, delay: 0.9, size: 3, color: 'var(--spirits-magenta)', duration: 3.0 },
]

/** Home, at the bottom: last month's Employees of the Month, with what voters said about them. */
export function EotmSpotlight({ spotlight }: { spotlight: Spotlight }) {
  const { month, winners, reasons } = spotlight
  const [y, m] = month.split('-').map(Number)
  const monthName = new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long' })

  return (
    <Link
      href="/employee-of-the-month"
      aria-labelledby="eotm-title"
      className="relative block overflow-hidden rounded-[18px] border border-gl-hairline bg-gl-surface px-4 py-3.5 transition-colors hover:bg-white/[0.03]"
    >
      {CONFETTI.map((p, i) => (
        <span
          key={i}
          aria-hidden
          className="pointer-events-none absolute -top-1 rounded-full motion-reduce:hidden"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            animation: `eotm-fall ${p.duration}s ${p.delay}s infinite linear`,
          }}
        />
      ))}

      <div className="relative flex flex-col gap-3">
        <h2 id="eotm-title" className="text-center font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-fg">
          {`${monthName}'s ${winners.length > 1 ? 'Employees' : 'Employee'} of the Month`}
        </h2>

        <ul className={cn('grid gap-3', winners.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
          {winners.map(w => (
            <li key={w.id} className="flex min-w-0 items-center justify-center gap-2.5">
              <span className="relative shrink-0">
                <Avatar name={w.name} className="size-10 text-sm" />
                <Crown aria-hidden className="absolute -right-1 -top-1.5 size-4 rotate-12 fill-gl-yellow text-gl-yellow" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[15px] font-bold leading-tight text-gl-fg">{w.name}</span>
                {w.site && <span className="truncate text-xs text-gl-muted">{w.site}</span>}
              </span>
            </li>
          ))}
        </ul>

        <EotmQuotes reasons={reasons} />
      </div>
    </Link>
  )
}
