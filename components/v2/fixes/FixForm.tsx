'use client'

/* eslint-disable @next/next/no-img-element -- photos from Supabase storage; stickers from Figma */
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, CheckCircle2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { URGENCY, type FixUrgency } from '@/lib/v2/fixes'
import { Field, TextInput } from '@/components/v2/ui/form'
import { VENUES } from '@/components/v2/calendar/EventArt'

/** Figma: Request a fix (127:1571). */
export function FixForm() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [venue, setVenue] = useState<string | null>(null)
  const [spot, setSpot] = useState('')
  const [urgency, setUrgency] = useState<FixUrgency>('week')
  const [photo, setPhoto] = useState<string | null>(null)
  const [busy, setBusy] = useState<'upload' | 'send' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function upload(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) return setError('Photos must be an image under 10MB.')
    setBusy('upload')
    setError(null)
    const form = new FormData()
    form.append('file', file)
    const res = await fetch('/api/maintenance/upload', { method: 'POST', body: form }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok || !data?.url) return setError('The photo didn’t upload. Try again.')
    setPhoto(data.url)
  }

  async function send() {
    if (!title.trim()) return setError('Say what needs fixing.')
    setBusy('send')
    setError(null)
    const res = await fetch('/api/maintenance/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim(), venue, spot: spot.trim() || null, urgency, photoUrl: photo }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t send. Try again.')
    setSent(true)
    setTitle('')
    setSpot('')
    setPhoto(null)
    router.refresh()
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[20px] border border-gl-green/30 bg-gl-green/[0.08] px-6 py-8 text-center">
        <CheckCircle2 className="size-12 text-gl-green" />
        <h2 className="text-xl font-bold text-gl-fg">Sent to maintenance</h2>
        <p className="text-[15px] text-gl-muted">You&apos;ll get a notification when it&apos;s fixed.</p>
        <button type="button" onClick={() => setSent(false)} className="mt-1 rounded-[14px] bg-gl-raised px-5 py-3 text-[15px] font-semibold text-gl-fg">
          Report something else
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="What needs fixing?">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="e.g. Hand dryer in the gents isn't working" />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Where?</span>
        <div className="flex flex-wrap gap-2">
          {VENUES.map(v => (
            <button
              key={v.key}
              type="button"
              aria-pressed={venue === v.name}
              onClick={() => setVenue(venue === v.name ? null : v.name)}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold',
                venue === v.name ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
              )}
            >
              <img src={v.sticker} alt="" width={16} height={16} className="size-4 max-w-none" />
              {v.name}
            </button>
          ))}
        </div>
      </div>

      <Field label="Exact spot">
        <TextInput value={spot} onChange={e => setSpot(e.target.value)} maxLength={200} placeholder="e.g. Gents toilets, ground floor" />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">How urgent?</span>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(URGENCY) as FixUrgency[]).map(u => (
            <button
              key={u}
              type="button"
              aria-pressed={urgency === u}
              onClick={() => setUrgency(u)}
              className={cn(
                'rounded-full border px-3.5 py-2 text-sm font-semibold',
                urgency === u ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
              )}
            >
              {URGENCY[u].label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Add a photo</span>
        <div className="flex gap-2.5">
          {photo && (
            <span className="relative size-[72px] overflow-hidden rounded-2xl">
              <img src={photo} alt="" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => setPhoto(null)}
                aria-label="Remove photo"
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X className="size-3.5" />
              </button>
            </span>
          )}
          {!photo && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy != null}
              aria-label="Add a photo"
              className="flex size-[72px] items-center justify-center rounded-2xl border border-dashed border-white/20 text-gl-muted hover:border-white/35 disabled:opacity-60"
            >
              {busy === 'upload' ? <span className="text-xs">Uploading…</span> : <Camera className="size-6" />}
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => upload(e.target.files?.[0])} />
        </div>
      </div>

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        <button
          type="button"
          onClick={send}
          disabled={busy != null}
          className="w-full rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
        >
          {busy === 'send' ? 'Sending…' : 'Send to maintenance'}
        </button>
      </div>
    </div>
  )
}
