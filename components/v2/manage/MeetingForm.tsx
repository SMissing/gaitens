'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/v2/ui/primitives'
import { Field, TextInput } from '@/components/v2/ui/form'
import type { TeamMeeting } from '@/lib/v2/meetings-data'

const LENGTHS = [15, 30, 45, 60, 90]

function localParts(iso?: string) {
  const d = iso ? new Date(iso) : new Date(Date.now() + 86_400_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: iso ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '11:00' }
}

/** Manage · New / edit meeting: when, where, agenda and who's invited. */
export function MeetingForm({ meeting, people }: { meeting?: TeamMeeting; people: { id: string; name: string; site: string | null }[] }) {
  const router = useRouter()
  const start = localParts(meeting?.startsAt)
  const [title, setTitle] = useState(meeting?.title ?? '')
  const [date, setDate] = useState(start.date)
  const [time, setTime] = useState(start.time)
  const [length, setLength] = useState<number | null>(meeting?.durationMinutes ?? 45)
  const [location, setLocation] = useState(meeting?.location ?? '')
  const [agenda, setAgenda] = useState<string[]>(meeting?.agenda.length ? meeting.agenda : [''])
  const [invited, setInvited] = useState<string[]>(meeting?.attendees.map(a => a.userId) ?? [])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const nameById = useMemo(() => new Map(people.map(p => [p.id, p.name])), [people])
  const matches = useMemo(() => {
    const query = q.trim().toLowerCase()
    return query ? people.filter(p => !invited.includes(p.id) && p.name.toLowerCase().includes(query)).slice(0, 6) : []
  }, [people, q, invited])

  async function save() {
    if (!title.trim()) return setError('Give it a title.')
    setBusy('save')
    setError(null)
    const res = await fetch(meeting ? `/api/team-meetings/${meeting.id}` : '/api/team-meetings', {
      method: meeting ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        startsAt: new Date(`${date}T${time}`).toISOString(),
        durationMinutes: length,
        location: location.trim() || null,
        agenda: agenda.map(a => a.trim()).filter(Boolean),
        attendeeIds: invited,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.push(`/meetings/${meeting?.id ?? data?.meeting?.id}`)
    router.refresh()
  }

  async function remove() {
    if (!meeting) return
    setBusy('delete')
    const res = await fetch(`/api/team-meetings/${meeting.id}`, { method: 'DELETE' }).catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError('That didn’t delete.')
    router.push('/manage/meetings')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Title">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="e.g. Monday team brief" />
      </Field>
      <div className="flex gap-2.5">
        <Field label="Date" className="flex-1">
          <TextInput type="date" value={date} onChange={e => setDate(e.target.value)} />
        </Field>
        <Field label="Time" className="flex-1">
          <TextInput type="time" value={time} onChange={e => setTime(e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">How long</span>
        <div className="flex flex-wrap gap-2">
          {LENGTHS.map(l => (
            <button
              key={l}
              type="button"
              aria-pressed={length === l}
              onClick={() => setLength(l)}
              className={cn('rounded-full border px-3.5 py-2 text-sm font-semibold', length === l ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')}
            >
              {l < 60 ? `${l} min` : l === 60 ? '1 hour' : '1.5 hours'}
            </button>
          ))}
        </div>
      </div>
      <Field label="Where">
        <TextInput value={location} onChange={e => setLocation(e.target.value)} maxLength={200} placeholder="e.g. Garrison upstairs" />
      </Field>

      <section className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Agenda</span>
        {agenda.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-right text-sm text-gl-subtle">{i + 1}</span>
            <TextInput value={item} onChange={e => setAgenda(a => a.map((x, j) => (j === i ? e.target.value : x)))} maxLength={300} aria-label={`Agenda item ${i + 1}`} />
            {agenda.length > 1 && (
              <button type="button" onClick={() => setAgenda(a => a.filter((_, j) => j !== i))} aria-label="Remove item" className="p-1 text-gl-subtle hover:text-gl-fg">
                <X className="size-4" />
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={() => setAgenda(a => [...a, ''])} className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-white/20 px-4 py-2.5 text-sm font-semibold text-gl-muted hover:text-gl-fg">
          <Plus className="size-4" /> Add an item
        </button>
      </section>

      <section className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Who&apos;s coming {invited.length > 0 && <span className="text-gl-muted">· {invited.length}</span>}</span>
        <div className="flex flex-wrap gap-2">
          {invited.map(id => (
            <span key={id} className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-surface py-1 pl-1 pr-2 text-sm text-gl-fg">
              <Avatar name={nameById.get(id) ?? '?'} className="size-6 text-[9px]" />
              {nameById.get(id) ?? 'Someone'}
              <button type="button" onClick={() => setInvited(v => v.filter(x => x !== id))} aria-label="Remove" className="text-gl-subtle hover:text-gl-fg">
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
        <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
          <Search className="size-[18px] text-gl-subtle" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Invite someone" className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none" />
        </label>
        {matches.map(p => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setInvited(v => [...v, p.id])
              setQ('')
            }}
            className="flex items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/[0.04]"
          >
            <Avatar name={p.name} className="size-7 text-[10px]" />
            <span className="text-[15px] text-gl-fg">{p.name}</span>
            <span className="ml-auto text-xs text-gl-subtle">{p.site}</span>
          </button>
        ))}
      </section>

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 flex gap-2.5 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        {meeting &&
          (confirmDelete ? (
            <button type="button" onClick={remove} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-red px-4 py-[15px] text-base font-semibold text-white disabled:opacity-60">
              {busy === 'delete' ? 'Deleting…' : 'Delete meeting'}
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} aria-label="Delete meeting" className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-gl-fg">
              <Trash2 className="size-5" />
            </button>
          ))}
        {!confirmDelete && (
          <button type="button" onClick={save} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
            {busy === 'save' ? 'Saving…' : meeting ? 'Save changes' : 'Send invites'}
          </button>
        )}
      </div>
    </div>
  )
}
