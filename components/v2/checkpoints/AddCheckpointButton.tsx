'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Sheet } from '@/components/v2/ui/Sheet'
import { CheckpointForm } from './CheckpointForm'

export function AddCheckpointButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
      >
        <Plus className="size-4" />
        Add checkpoint
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="New checkpoint" className="gap-2">
        <CheckpointForm onSaved={() => setOpen(false)} />
      </Sheet>
    </>
  )
}
