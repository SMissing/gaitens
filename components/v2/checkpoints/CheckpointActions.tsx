'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, Pencil, Printer, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import type { Checkpoint } from '@/lib/v2/checkpoints'
import { CheckpointForm } from './CheckpointForm'

const btn =
  'flex items-center justify-center gap-2 rounded-[14px] bg-gl-raised px-4 py-3 text-[15px] font-semibold text-gl-fg transition-colors hover:bg-white/15 disabled:opacity-60'

/** Print, edit, swap the QR code, or archive a checkpoint. */
export function CheckpointActions({ checkpoint }: { checkpoint: Checkpoint }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState<'rotate' | 'archive' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function patch(body: object, after?: () => void) {
    setBusy(true)
    setError(null)
    const res = await fetch(`/api/checkpoints/${checkpoint.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null)
    setBusy(false)
    setConfirm(null)
    if (!res?.ok) return setError('That didn’t save. Try again.')
    after?.()
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-2.5 print:hidden">
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => window.print()} className={btn}>
          <Printer className="size-[18px]" />
          Print QR
        </button>
        <button type="button" onClick={() => setEditing(true)} className={btn}>
          <Pencil className="size-[18px]" />
          Edit
        </button>
        {confirm === 'rotate' ? (
          <button
            type="button"
            onClick={() => patch({ rotateToken: true })}
            disabled={busy}
            className={cn(btn, 'bg-gl-amber/20 text-gl-amber')}
          >
            Old QR stops working
          </button>
        ) : (
          <button type="button" onClick={() => setConfirm('rotate')} className={btn}>
            <RefreshCw className="size-[18px]" />
            New QR code
          </button>
        )}
        {confirm === 'archive' ? (
          <button
            type="button"
            onClick={() => patch({ active: false }, () => router.push('/manager/checkpoints'))}
            disabled={busy}
            className={cn(btn, 'bg-gl-red/20 text-gl-red')}
          >
            Confirm archive
          </button>
        ) : (
          <button type="button" onClick={() => setConfirm('archive')} className={btn}>
            <Archive className="size-[18px]" />
            Archive
          </button>
        )}
      </div>
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <Sheet open={editing} onClose={() => setEditing(false)} title="Edit checkpoint" className="gap-2">
        <CheckpointForm checkpoint={checkpoint} onSaved={() => setEditing(false)} />
      </Sheet>
    </div>
  )
}
