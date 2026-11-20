'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { IconTile } from '@/components/v2/ui/primitives'
import { Sheet } from '@/components/v2/ui/Sheet'
import { QUICK_ACTIONS } from './nav'

/** Figma: Quick actions sheet (55:1217). Bottom sheet on phone, centred panel on desktop. */
export function QuickActionsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Quick actions" className="gap-1">
      {QUICK_ACTIONS.map(({ label, description, href, icon: Icon, tone }) => (
        <Link
          key={href}
          href={href}
          onClick={onClose}
          className="flex items-center gap-3.5 rounded-2xl px-1 py-2.5 transition-colors hover:bg-white/[0.04]"
        >
          <IconTile size="lg" className={tone}>
            <Icon />
          </IconTile>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-base font-semibold tracking-[-0.01em] text-gl-fg">{label}</span>
            <span className="truncate text-[13px] text-gl-muted">{description}</span>
          </span>
          <ChevronRight className="size-[18px] shrink-0 text-gl-subtle" />
        </Link>
      ))}
    </Sheet>
  )
}
