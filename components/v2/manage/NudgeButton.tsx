'use client'

import { useState } from 'react'
import { Bell, Check } from 'lucide-react'

/** Leave out courseId to remind them about all their unfinished required training. */
export function NudgeButton({ userId, courseId, outstanding }: { userId: string; courseId?: string; outstanding?: number }) {
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle')

  async function nudge() {
    setState('busy')
    const res = await fetch('/api/training/nudge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, courseId, outstanding }),
    }).catch(() => null)
    setState(res?.ok ? 'sent' : 'error')
  }

  return (
    <button
      type="button"
      onClick={nudge}
      disabled={state === 'busy' || state === 'sent'}
      className="flex shrink-0 items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg disabled:opacity-70"
    >
      {state === 'sent' ? <Check className="size-4 text-gl-green" /> : <Bell className="size-4" />}
      {state === 'sent' ? 'Sent' : state === 'error' ? 'Try again' : 'Nudge'}
    </button>
  )
}
