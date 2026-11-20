'use client'

/* eslint-disable @next/next/no-img-element -- local preview of the chosen photo */
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ban, Camera } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Field, TextInput } from '@/components/v2/ui/form'

const REASONS = ['Violence', 'Theft', 'Abuse to staff', 'Drugs', 'Other']
const LENGTHS = [
  { label: '1 month', value: 1, unit: 'months' },
  { label: '6 months', value: 6, unit: 'months' },
  { label: '12 months', value: 12, unit: 'months' },
  { label: 'Life', value: 1, unit: 'life' },
] as const

/** Figma: Manage · Bar someone (74:966). Posts to /api/barred/upload (a photo is required). */
export function BarForm() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [reason, setReason] = useState<string | null>(null)
  const [other, setOther] = useState('')
  const [length, setLength] = useState<(typeof LENGTHS)[number]>(LENGTHS[2])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function pick(f: File | undefined) {
    if (!f) return
    if (!f.type.startsWith('image/') || f.size > 10 * 1024 * 1024) return setError('Photos must be an image under 10MB.')
    setError(null)
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  async function save() {
    const why = reason === 'Other' ? other.trim() : reason
    if (!file) return setError('Add a photo so door staff can spot them.')
    if (!why) return setError('Pick a reason.')
    setBusy(true)
    setError(null)
    const form = new FormData()
    form.append('file', file)
    if (name.trim()) form.append('name', name.trim())
    form.append('reason', why)
    form.append('barDurationValue', String(length.value))
    form.append('barDurationUnit', length.unit)
    const res = await fetch('/api/barred/upload', { method: 'POST', body: form }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.push('/manage/barred')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label={file ? 'Change photo' : 'Add a photo'}
          className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 text-gl-muted"
        >
          {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <Camera className="size-7" />}
        </button>
        <span className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold text-gl-fg">{file ? 'Photo added' : 'Add a photo'}</span>
          <span className="text-[13px] text-gl-muted">So door staff at every venue can spot them.</span>
        </span>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => pick(e.target.files?.[0])} />
      </div>

      <Field label="Name or description">
        <TextInput value={name} onChange={e => setName(e.target.value)} maxLength={120} placeholder="e.g. Tall, red cap, Arsenal shirt" />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Reason</span>
        <div className="flex flex-wrap gap-2">
          {REASONS.map(r => (
            <button
              key={r}
              type="button"
              aria-pressed={reason === r}
              onClick={() => setReason(r)}
              className={cn('rounded-full border px-3.5 py-2 text-sm font-semibold', reason === r ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')}
            >
              {r}
            </button>
          ))}
        </div>
        {reason === 'Other' && <TextInput value={other} onChange={e => setOther(e.target.value)} maxLength={300} placeholder="What happened?" aria-label="Reason" />}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">How long</span>
        <div role="radiogroup" className="flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]">
          {LENGTHS.map(l => (
            <button
              key={l.label}
              type="button"
              role="radio"
              aria-checked={length === l}
              onClick={() => setLength(l)}
              className={cn('flex-1 rounded-[9px] py-2 text-sm font-semibold', length === l ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted')}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-gl-subtle">Bars apply at every venue.</p>
      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        <button type="button" onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
          <Ban className="size-5" />
          {busy ? 'Saving…' : 'Add to barred list'}
        </button>
      </div>
    </div>
  )
}
