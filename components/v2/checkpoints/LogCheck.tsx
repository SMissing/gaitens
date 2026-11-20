'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { TextArea } from '@/components/v2/ui/form'

/** Logs a check at a checkpoint. A button, not an auto-log, so link previews can't record scans. */
export function LogCheck({ token, name }: { token: string; name: string }) {
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ at: string; next: string | null } | null>(null)

  async function log() {
    setSending(true)
    setError(null)
    const res = await fetch('/api/checkpoints/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, note: note.trim() || null }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSending(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t log. Try again.')
    const clock = (iso: string) =>
      new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })
    setDone({ at: clock(data.scannedAt), next: data.nextDueAt ? clock(data.nextDueAt) : null })
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[20px] border border-gl-green/30 bg-gl-green/[0.08] px-6 py-10 text-center">
        <CheckCircle2 className="size-14 text-gl-green" />
        <h2 className="font-display text-[34px] font-black uppercase leading-9 text-gl-fg">Checked</h2>
        <p className="text-[15px] text-gl-muted">
          {name} at {done.at}.{done.next && ` Next check due ${done.next}.`}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <TextArea
        value={note}
        onChange={e => setNote(e.target.value)}
        rows={2}
        maxLength={500}
        placeholder="Anything to flag? (optional)"
        aria-label="Note"
      />
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={log}
        disabled={sending}
        className="rounded-[14px] bg-gl-yellow px-4 py-[17px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {sending ? 'Logging…' : 'Log this check'}
      </button>
    </div>
  )
}
