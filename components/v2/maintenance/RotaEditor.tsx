'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Trash2 } from 'lucide-react'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Avatar, Surface } from '@/components/v2/ui/primitives'
import { Field, TextArea, TextInput } from '@/components/v2/ui/form'

export interface RotaEntry {
  id: string
  date: string
  startTime: string | null
  endTime: string | null
  notes: string | null
  userName: string
}

const ACCENTS = ['bg-gl-learn', 'bg-gl-calendar', 'bg-gl-green', 'bg-gl-amber']

function AddJob({ open, onClose, day, people }: { open: boolean; onClose: () => void; day: string; people: { id: string; name: string }[] }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [who, setWho] = useState<{ id: string; name: string } | null>(null)
  const [date, setDate] = useState(day)
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('12:00')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const matches = useMemo(() => {
    const query = q.trim().toLowerCase()
    return query ? people.filter(p => p.name.toLowerCase().includes(query)).slice(0, 6) : []
  }, [people, q])

  async function save() {
    if (!who) return setError('Pick who it’s for.')
    setBusy(true)
    setError(null)
    const res = await fetch('/api/maintenance/rota', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: who.id, date, startTime: start || null, endTime: end || null, notes: notes.trim() || null }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save.')
    setNotes('')
    router.refresh()
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add a job" className="gap-3">
      <div className="mx-1 flex flex-col gap-1.5">
        {who ? (
          <button type="button" onClick={() => setWho(null)} className="flex items-center gap-3 rounded-2xl border border-gl-hairline bg-gl-surface p-3 text-left">
            <Avatar name={who.name} className="size-8 text-[10px]" />
            <span className="flex-1 text-[15px] font-semibold text-gl-fg">{who.name}</span>
            <span className="text-xs text-gl-muted">Change</span>
          </button>
        ) : (
          <>
            <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
              <Search className="size-[18px] text-gl-subtle" />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Who's doing it?" className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none" />
            </label>
            {matches.map(p => (
              <button key={p.id} type="button" onClick={() => setWho(p)} className="flex items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/[0.04]">
                <Avatar name={p.name} className="size-7 text-[10px]" />
                <span className="text-[15px] text-gl-fg">{p.name}</span>
              </button>
            ))}
          </>
        )}
      </div>
      <Field label="Day" className="px-1">
        <TextInput type="date" value={date} onChange={e => setDate(e.target.value)} />
      </Field>
      <div className="flex gap-2.5 px-1">
        <Field label="From" className="flex-1">
          <TextInput type="time" value={start} onChange={e => setStart(e.target.value)} />
        </Field>
        <Field label="To" className="flex-1">
          <TextInput type="time" value={end} onChange={e => setEnd(e.target.value)} />
        </Field>
      </div>
      <Field label="The job" className="px-1">
        <TextArea value={notes} onChange={e => setNotes(e.target.value)} rows={2} maxLength={1000} placeholder="e.g. Fix ice machine, Garrison" />
      </Field>
      {error && <p className="px-1 text-[13px] text-gl-red">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="mx-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
        {busy ? 'Saving…' : 'Add to rota'}
      </button>
    </Sheet>
  )
}

/** Figma: Manage · Maintenance rota (75:1224). */
export function RotaEditor({ day, entries, people }: { day: string; entries: RotaEntry[]; people: { id: string; name: string }[] }) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  async function remove(id: string) {
    const res = await fetch(`/api/maintenance/rota/${id}`, { method: 'DELETE' }).catch(() => null)
    setConfirmId(null)
    if (res?.ok) router.refresh()
  }

  return (
    <div className="flex flex-col gap-2.5">
      {entries.length === 0 ? (
        <Surface className="px-4 py-5 text-[15px] text-gl-muted">Nothing on the rota this day.</Surface>
      ) : (
        entries.map((e, i) => (
          <Surface key={e.id} className="flex items-center gap-3 p-3.5">
            <span className={`h-12 w-1 shrink-0 rounded-full ${ACCENTS[i % ACCENTS.length]}`} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-xs text-gl-muted">
                {e.startTime && e.endTime ? `${e.startTime.slice(0, 5)} to ${e.endTime.slice(0, 5)}` : e.startTime ? `From ${e.startTime.slice(0, 5)}` : 'All day'}
              </span>
              <span className="truncate text-base font-semibold text-gl-fg">{e.notes || 'Maintenance shift'}</span>
              <span className="truncate text-xs text-gl-subtle">{e.userName}</span>
            </span>
            {confirmId === e.id ? (
              <button type="button" onClick={() => remove(e.id)} className="shrink-0 rounded-full bg-gl-red px-3 py-1.5 text-xs font-semibold text-white">
                Remove
              </button>
            ) : (
              <>
                <Avatar name={e.userName} className="size-8 text-[10px]" />
                <button type="button" onClick={() => setConfirmId(e.id)} aria-label="Remove from rota" className="shrink-0 p-1 text-gl-subtle hover:text-gl-fg">
                  <Trash2 className="size-4" />
                </button>
              </>
            )}
          </Surface>
        ))
      )}
      <button type="button" onClick={() => setAdding(true)} className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-white/20 px-4 py-[13px] text-[15px] font-semibold text-gl-muted hover:text-gl-fg">
        <Plus className="size-4" /> Add a job
      </button>
      <AddJob key={day} open={adding} onClose={() => setAdding(false)} day={day} people={people} />
    </div>
  )
}
