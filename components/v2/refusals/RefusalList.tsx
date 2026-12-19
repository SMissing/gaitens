'use client'

import { useState, type ReactNode } from 'react'
import { Ban, BadgeCheck, ChevronRight, Pencil, Users, Wine, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { IconTile, Surface } from '@/components/v2/ui/primitives'
import { ITEM_LABEL, REASON_LONG, REASON_SHORT, TZ, shortName, shortWhen, type Refusal, type RefusalReason } from '@/lib/v2/refusals'

const REASON_TILE: Record<RefusalReason, { icon: ReactNode; tone: string }> = {
  no_id: { icon: <X />, tone: 'bg-gl-red/[0.16] text-gl-red' },
  fake_id: { icon: <BadgeCheck />, tone: 'bg-gl-red/[0.16] text-gl-red' },
  too_drunk: { icon: <Wine />, tone: 'bg-gl-manage/[0.16] text-gl-manage' },
  proxy: { icon: <Users />, tone: 'bg-gl-amber/[0.16] text-gl-amber' },
  barred: { icon: <Ban />, tone: 'bg-gl-red/[0.16] text-gl-red' },
  other: { icon: <Pencil />, tone: 'bg-gl-raised text-gl-muted' },
}

const fullWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TZ })

/** Figma: Refusals review › Latest (139:877). Tap a row to read the whole record. */
export function RefusalList({ refusals }: { refusals: Refusal[] }) {
  const [open, setOpen] = useState<Refusal | null>(null)

  return (
    <>
      <Surface>
        <ul className="divide-y divide-gl-hairline">
          {refusals.map(r => {
            const tile = REASON_TILE[r.reason]
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => setOpen(r)}
                  className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-white/[0.03] focus-visible:bg-white/[0.05] focus-visible:outline-none"
                >
                  <IconTile className={tile.tone}>{tile.icon}</IconTile>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-gl-fg">
                      {`${REASON_SHORT[r.reason]}  ·  ${ITEM_LABEL[r.item].toLowerCase()}`}
                    </span>
                    <span className="truncate whitespace-pre text-[13px] text-gl-muted">
                      {`${r.venue}  ·  ${shortWhen(r.refusedAt)}  ·  ${shortName(r.loggedByName)}`}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                </button>
              </li>
            )
          })}
        </ul>
      </Surface>

      <Sheet open={open != null} onClose={() => setOpen(null)} title="Refusal">
        {open && (
          <dl className="flex flex-col gap-3.5 pb-2">
            {(
              [
                ['When', fullWhen(open.refusedAt)],
                ['Venue', open.venue],
                ['Reason', REASON_LONG[open.reason]],
                ['Tried to buy', ITEM_LABEL[open.item]],
                ['Description', open.description || 'None given'],
                ['Logged by', open.loggedByName],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-gl-subtle">{k}</dt>
                <dd className={cn('text-[15px] text-gl-fg', k === 'Description' && !open.description && 'text-gl-muted')}>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Sheet>
    </>
  )
}
