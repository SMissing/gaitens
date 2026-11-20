import { cn } from '@/lib/utils'
import type { CheckState } from '@/lib/v2/checkpoints'

const PILL: Record<CheckState, { label: string; className: string }> = {
  ok: { label: 'On time', className: 'bg-gl-green/[0.14] text-gl-green' },
  due: { label: 'Due now', className: 'bg-gl-amber/[0.16] text-gl-amber' },
  late: { label: 'Late', className: 'bg-gl-red/[0.16] text-gl-red' },
  off: { label: 'Off hours', className: 'bg-gl-raised text-gl-subtle' },
}

export function CheckpointStatePill({ state, className }: { state: CheckState; className?: string }) {
  return (
    <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold', PILL[state].className, className)}>
      {PILL[state].label}
    </span>
  )
}
