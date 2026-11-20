import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Surface } from '@/components/v2/ui/primitives'
import { BadgeApproval, TimeOffApproval, type BadgeItem, type TimeOffItem } from './ApprovalCards'

/** Time off / Badges switch and the cards under it (Figma: Manage · Approvals 63:565, desktop column 113:2839). */
export function ApprovalsTabs({ tab, basePath, counts }: { tab: 'time-off' | 'badges'; basePath: string; counts: { timeOff: number; badges: number } }) {
  const tabs = [
    { key: 'time-off', label: 'Time off', count: counts.timeOff },
    { key: 'badges', label: 'Badges', count: counts.badges },
  ]
  return (
    <nav aria-label="Approvals" className="flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]">
      {tabs.map(t => (
        <Link
          key={t.key}
          href={`${basePath}?tab=${t.key}`}
          scroll={false}
          aria-current={tab === t.key ? 'page' : undefined}
          className={cn(
            'flex flex-1 items-center justify-center gap-1.5 rounded-[9px] py-2 text-sm font-semibold',
            tab === t.key ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted hover:text-gl-fg'
          )}
        >
          {t.label}
          {t.count > 0 && <span className="opacity-60">{t.count}</span>}
        </Link>
      ))}
    </nav>
  )
}

export function ApprovalsList({
  tab,
  timeOff,
  badges,
  canAct,
}: {
  tab: 'time-off' | 'badges'
  timeOff: TimeOffItem[]
  badges: BadgeItem[]
  /** Only the time off approver decides (lib/v2/time-off-approver) */
  canAct: boolean
}) {
  if (tab === 'time-off') {
    return timeOff.length === 0 ? (
      <Surface className="px-4 py-5 text-[15px] text-gl-muted">No time off waiting.</Surface>
    ) : (
      <>
        {timeOff.map(item => (
          <TimeOffApproval key={`${item.kind}-${item.id}`} item={item} canAct={canAct} />
        ))}
      </>
    )
  }
  return badges.length === 0 ? (
    <Surface className="px-4 py-5 text-[15px] text-gl-muted">No badge requests waiting.</Surface>
  ) : (
    <>
      {badges.map(item => (
        <BadgeApproval key={item.id} item={item} />
      ))}
    </>
  )
}
