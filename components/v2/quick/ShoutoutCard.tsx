import { Sparkles } from 'lucide-react'
import { ago } from '@/lib/v2/format'
import type { ShoutoutRow } from '@/lib/v2/shoutouts-data'
import { Avatar, Surface } from '@/components/v2/ui/primitives'

/** A shout-out as it appears on Home and in the feed. */
export function ShoutoutCard({ shoutout }: { shoutout: ShoutoutRow }) {
  const to = shoutout.to?.name ?? 'Someone'
  return (
    <Surface className="flex flex-col gap-2.5 p-3.5">
      <div className="flex items-center gap-2.5">
        <Avatar name={to} className="size-9 text-xs" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15px] font-semibold text-gl-fg">{to}</span>
          <span suppressHydrationWarning className="truncate text-xs text-gl-muted">
            {[`from ${shoutout.from?.name.split(' ')[0] ?? 'a teammate'}`, ago(shoutout.createdAt)].join('  ·  ')}
          </span>
        </span>
        {shoutout.reason && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-gl-yellow/[0.14] px-2 py-1 text-[11px] font-semibold text-gl-yellow">
            <Sparkles className="size-3" />
            {shoutout.reason}
          </span>
        )}
      </div>
      <p className="text-[15px] leading-[22px] text-gl-fg/90">&ldquo;{shoutout.message}&rdquo;</p>
    </Surface>
  )
}
