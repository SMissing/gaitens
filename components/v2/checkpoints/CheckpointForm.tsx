'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers from Figma */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Field, TextInput, ToggleRow } from '@/components/v2/ui/form'
import { VENUES } from '@/components/v2/calendar/EventArt'
import type { Checkpoint } from '@/lib/v2/checkpoints'

const INTERVALS = [
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: 'Hourly' },
  { minutes: 120, label: '2 hours' },
  { minutes: 240, label: '4 hours' },
]

/** Create or edit a checkpoint. On create it opens the new checkpoint so the QR can be printed. */
export function CheckpointForm({ checkpoint, onSaved }: { checkpoint?: Checkpoint; onSaved?: () => void }) {
  const router = useRouter()
  const [name, setName] = useState(checkpoint?.name ?? '')
  const [venue, setVenue] = useState(checkpoint?.venue ?? '')
  const [interval, setIntervalMinutes] = useState(checkpoint?.intervalMinutes ?? 60)
  const [hoursOn, setHoursOn] = useState(Boolean(checkpoint?.activeFrom))
  const [from, setFrom] = useState(checkpoint?.activeFrom?.slice(0, 5) ?? '18:00')
  const [to, setTo] = useState(checkpoint?.activeTo?.slice(0, 5) ?? '03:00')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (!name.trim()) return setError('Give it a name, e.g. Toilets check.')
    setSaving(true)
    setError(null)
    const res = await fetch(checkpoint ? `/api/checkpoints/${checkpoint.id}` : '/api/checkpoints', {
      method: checkpoint ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        venue: venue || null,
        intervalMinutes: interval,
        activeFrom: hoursOn ? from : null,
        activeTo: hoursOn ? to : null,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSaving(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    if (!checkpoint && data?.checkpoint?.id) router.push(`/manager/checkpoints/${data.checkpoint.id}`)
    router.refresh()
    onSaved?.()
  }

  return (
    <div className="flex flex-col gap-4 px-1">
      <Field label="Name">
        <TextInput value={name} onChange={e => setName(e.target.value)} maxLength={120} placeholder="e.g. Toilets check" />
      </Field>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Where</span>
        <div className="flex flex-wrap gap-2">
          {VENUES.map(v => (
            <button
              key={v.key}
              type="button"
              aria-pressed={venue === v.name}
              onClick={() => setVenue(venue === v.name ? '' : v.name)}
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
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Check every</span>
        <div className="flex flex-wrap gap-2">
          {INTERVALS.map(i => (
            <button
              key={i.minutes}
              type="button"
              aria-pressed={interval === i.minutes}
              onClick={() => setIntervalMinutes(i.minutes)}
              className={cn(
                'rounded-full border px-3.5 py-2 text-sm font-semibold',
                interval === i.minutes ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
              )}
            >
              {i.label}
            </button>
          ))}
        </div>
      </div>
      <ToggleRow
        title="Only during set hours"
        hint="Outside these hours nobody is chased. Can run past midnight."
        checked={hoursOn}
        onChange={setHoursOn}
      />
      {hoursOn && (
        <div className="flex gap-2.5">
          <Field label="From" className="flex-1">
            <TextInput type="time" value={from} onChange={e => setFrom(e.target.value)} />
          </Field>
          <Field label="Until" className="flex-1">
            <TextInput type="time" value={to} onChange={e => setTo(e.target.value)} />
          </Field>
        </div>
      )}
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {saving ? 'Saving…' : checkpoint ? 'Save changes' : 'Add checkpoint'}
      </button>
    </div>
  )
}
