'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChoiceGroup, type ChoiceOption } from '@/components/v2/ui/Choice'
import { TextArea } from '@/components/v2/ui/form'
import { SectionLabel } from '@/components/v2/ui/primitives'
import { KIND_LABEL, REQUEST_KINDS, type RequestKind } from '@/lib/v2/data-requests-shared'

const OPTIONS: ChoiceOption<RequestKind>[] = REQUEST_KINDS.map(k => ({ value: k, label: KIND_LABEL[k] }))

/** Ask about your data or make a complaint. Goes to the admins' Requests tab. */
export function DataRequestForm() {
  const router = useRouter()
  const [kind, setKind] = useState<RequestKind | null>(null)
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function submit() {
    if (!kind) return setError('Pick what you need')
    if (!details.trim()) return setError('Tell us a bit more')
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/data-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, details }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) return setError(body.error ?? 'Could not send that. Try again.')
      setSent(true)
      setKind(null)
      setDetails('')
      router.refresh()
    } catch {
      setError('Could not reach the portal. Check your connection.')
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-3 rounded-[18px] bg-gl-green/[0.1] p-4">
        <p className="text-[15px] font-semibold text-gl-green">Sent. An admin will reply here within a month.</p>
        <button type="button" onClick={() => setSent(false)} className="self-start text-sm font-semibold text-gl-fg underline-offset-4 hover:underline">
          Send another
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ChoiceGroup label="What do you need?" options={OPTIONS} value={kind} onChange={setKind} />
      <div>
        <SectionLabel className="text-gl-you">Details</SectionLabel>
        <TextArea
          rows={4}
          maxLength={2000}
          value={details}
          onChange={e => setDetails(e.target.value)}
          placeholder="What would you like, or what went wrong?"
          aria-label="Details"
        />
      </div>
      {error && <p className="text-[13px] text-gl-red" role="status">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={busy}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {busy ? 'Sending…' : 'Send to admins'}
      </button>
    </div>
  )
}
