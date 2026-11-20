import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { describeWindow, formatClock } from '@/lib/v2/checkpoints'
import { getCheckpoints } from '@/lib/v2/checkpoints-data'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { Surface } from '@/components/v2/ui/primitives'
import { CheckpointStatePill } from '@/components/v2/checkpoints/CheckpointStatePill'
import { AddCheckpointButton } from '@/components/v2/checkpoints/AddCheckpointButton'

const RANK = { late: 0, due: 1, ok: 2, off: 3 } as const

/** Manage · Checkpoints: QR check stations, what's due, and who checked last. */
export default async function ManagerCheckpointsPage() {
  await requireManager()
  const checkpoints = await getCheckpoints()
  const ordered = [...checkpoints].sort((a, b) => RANK[a.state] - RANK[b.state])

  return (
    <ManageFrame
      title="Checkpoints"
      closeHref="/manage"
      subtitle="Staff scan these QR codes when they do a check. Late checks ping managers."
    >
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <AddCheckpointButton />
        </div>
        {ordered.length === 0 ? (
          <Surface className="px-4 py-5 text-[15px] text-gl-muted">
            No checkpoints yet. Add one, print its QR code and stick it where the check happens.
          </Surface>
        ) : (
          <Surface>
            <ul className="divide-y divide-gl-hairline">
              {ordered.map(cp => {
                const last = cp.lastScan
                  ? `Last ${formatClock(new Date(cp.lastScan.scannedAt))}${
                      cp.lastScan.userName ? ` by ${cp.lastScan.userName.split(' ')[0]}` : ''
                    }`
                  : describeWindow(cp)
                return (
                  <li key={cp.id}>
                    <Link
                      href={`/manager/checkpoints/${cp.id}`}
                      className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]"
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate text-[15px] font-semibold text-gl-fg">{cp.name}</span>
                        <span className="truncate text-[13px] text-gl-muted">
                          {[cp.venue, last].filter(Boolean).join('  ·  ')}
                        </span>
                      </span>
                      <CheckpointStatePill state={cp.state} />
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </Surface>
        )}
      </div>
    </ManageFrame>
  )
}
