'use client'

/* eslint-disable @next/next/no-img-element -- photos from Supabase storage */
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FixRequest } from '@/lib/v2/fixes'
import { TextArea } from '@/components/v2/ui/form'
import { getLocation } from './ShiftCard'

/** Figma: Clock out (126:1826). Tick finished jobs, say what you did, add photos, confirm. */
export function ClockOutForm({ jobs }: { jobs: FixRequest[] }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [done, setDone] = useState<Set<string>>(() => new Set(jobs.filter(j => j.status === 'done').map(j => j.id)))
  const [notes, setNotes] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [busy, setBusy] = useState<'upload' | 'save' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function upload(files: FileList | null) {
    const list = Array.from(files ?? [])
    if (!list.length) return
    if (photos.length + list.length > 6) return setError('Up to 6 photos per shift.')
    setBusy('upload')
    setError(null)
    for (const file of list) {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/maintenance/upload', { method: 'POST', body: form }).catch(() => null)
      const data = await res?.json().catch(() => null)
      if (!res?.ok || !data?.url) {
        setBusy(null)
        return setError('A photo didn’t upload. Try again.')
      }
      setPhotos(p => [...p, data.url])
    }
    setBusy(null)
  }

  async function confirm() {
    setBusy('save')
    setError(null)
    // Close the jobs that were ticked off and aren't already done
    const toClose = jobs.filter(j => done.has(j.id) && j.status !== 'done')
    const results = await Promise.all(
      toClose.map(j =>
        fetch(`/api/maintenance/requests/${j.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'done' }),
        }).catch(() => null)
      )
    )
    if (results.some(r => !r?.ok)) {
      setBusy(null)
      return setError('Some jobs didn’t update. Try again.')
    }
    const res = await fetch('/api/maintenance/shifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'clock_out', notes: notes.trim() || null, photos, ...(await getLocation()) }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'Couldn’t clock out. Try again.')
    router.push('/maintenance/shifts')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-5">
      {jobs.length > 0 && (
        <section>
          <div className="flex items-center justify-between pb-2.5">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-green">Jobs done</h2>
            <span className="text-[13px] text-gl-muted">Tick what you finished</span>
          </div>
          <div className="overflow-hidden rounded-[18px] border border-gl-hairline bg-gl-surface">
            {jobs.map(j => {
              const on = done.has(j.id)
              return (
                <button
                  key={j.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  disabled={j.status === 'done'}
                  onClick={() =>
                    setDone(s => {
                      const next = new Set(s)
                      if (next.has(j.id)) next.delete(j.id)
                      else next.add(j.id)
                      return next
                    })
                  }
                  className="flex w-full items-center gap-3 border-b border-gl-hairline px-3.5 py-3 text-left last:border-0"
                >
                  <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-gl-green bg-gl-green text-gl-ink' : 'border-gl-subtle')}>
                    {on && <Check className="size-4" strokeWidth={3} />}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className={cn('truncate text-[15px] font-semibold', on ? 'text-gl-muted line-through' : 'text-gl-fg')}>{j.title}</span>
                    <span className="truncate text-xs text-gl-subtle">{[j.venue, j.spot].filter(Boolean).join('  ·  ')}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">What did you do today?</span>
        <TextArea value={notes} onChange={e => setNotes(e.target.value)} rows={4} maxLength={4000} placeholder="Jobs, parts ordered, anything the next person should know" />
      </label>

      <section>
        <div className="flex items-center justify-between pb-2.5">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-learn">Photos</h2>
          <span className="text-[13px] text-gl-muted">{photos.length} of 6</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {photos.map(p => (
            <span key={p} className="relative size-[72px] overflow-hidden rounded-2xl">
              <img src={p} alt="" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => setPhotos(ps => ps.filter(x => x !== p))}
                aria-label="Remove photo"
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          {photos.length < 6 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy != null}
              aria-label="Add photos"
              className="flex size-[72px] items-center justify-center rounded-2xl border border-dashed border-white/20 text-gl-muted disabled:opacity-60"
            >
              {busy === 'upload' ? <span className="text-xs">Uploading…</span> : <Camera className="size-6" />}
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={e => upload(e.target.files)} />
        </div>
      </section>

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        <button type="button" onClick={confirm} disabled={busy != null} className="w-full rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
          {busy === 'save' ? 'Clocking out…' : 'Confirm clock out'}
        </button>
      </div>
    </div>
  )
}
