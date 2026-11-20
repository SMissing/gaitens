'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Trash2 } from 'lucide-react'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Avatar, Surface } from '@/components/v2/ui/primitives'
import { TextArea } from '@/components/v2/ui/form'

export interface DisciplinaryRow {
  id: string
  userId: string
  name: string
  site: string | null
  reason: string | null
  createdAt: string
  by: string | null
}

function AddSheet({ open, onClose, people }: { open: boolean; onClose: () => void; people: { id: string; name: string; site: string | null }[] }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [who, setWho] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const matches = useMemo(() => {
    const query = q.trim().toLowerCase()
    return query ? people.filter(p => p.name.toLowerCase().includes(query)).slice(0, 6) : []
  }, [people, q])
  const chosen = people.find(p => p.id === who)

  async function save() {
    if (!who) return setError('Pick who it’s for.')
    if (!reason.trim()) return setError('Say what happened.')
    setBusy(true)
    setError(null)
    const res = await fetch('/api/disciplinaries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: who, reason: reason.trim() }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    setWho(null)
    setReason('')
    router.refresh()
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Record a disciplinary" className="gap-3">
      {chosen ? (
        <button type="button" onClick={() => setWho(null)} className="mx-1 flex items-center gap-3 rounded-2xl border border-gl-hairline bg-gl-surface p-3 text-left">
          <Avatar name={chosen.name} className="size-9 text-xs" />
          <span className="flex-1 text-[15px] font-semibold text-gl-fg">{chosen.name}</span>
          <span className="text-xs text-gl-muted">Change</span>
        </button>
      ) : (
        <div className="mx-1 flex flex-col gap-1.5">
          <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
            <Search className="size-[18px] text-gl-subtle" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Who is it for?" className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none" />
          </label>
          {matches.map(p => (
            <button key={p.id} type="button" onClick={() => setWho(p.id)} className="flex items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/[0.04]">
              <Avatar name={p.name} className="size-7 text-[10px]" />
              <span className="text-[15px] text-gl-fg">{p.name}</span>
              <span className="ml-auto text-xs text-gl-subtle">{p.site}</span>
            </button>
          ))}
        </div>
      )}
      <TextArea value={reason} onChange={e => setReason(e.target.value)} rows={4} placeholder="What happened, and what was agreed" aria-label="Reason" className="mx-1 w-auto" />
      {error && <p className="px-1 text-[13px] text-gl-red">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="mx-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
        {busy ? 'Saving…' : 'Record it'}
      </button>
    </Sheet>
  )
}

/** Figma: Manage · Disciplinaries (74:1168), using the records the app stores today. */
export function DisciplinaryList({ rows, people }: { rows: DisciplinaryRow[]; people: { id: string; name: string; site: string | null }[] }) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const counts = rows.reduce<Record<string, number>>((m, r) => ({ ...m, [r.userId]: (m[r.userId] ?? 0) + 1 }), {})

  async function remove(id: string) {
    const res = await fetch(`/api/disciplinaries/${id}`, { method: 'DELETE' }).catch(() => null)
    setConfirmId(null)
    if (res?.ok) router.refresh()
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => setAdding(true)} className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-raised px-4 py-[13px] text-[15px] font-semibold text-gl-fg hover:bg-white/15">
        <Plus className="size-4" /> Record a disciplinary
      </button>
      {rows.length === 0 ? (
        <Surface className="px-4 py-5 text-[15px] text-gl-muted">Nothing on record.</Surface>
      ) : (
        rows.map(r => (
          <Surface key={r.id} className="flex flex-col gap-2.5 rounded-[20px] p-4">
            <div className="flex items-center gap-3">
              <Avatar name={r.name} className="size-10 text-sm" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-base font-semibold text-gl-fg">{r.name}</span>
                <span className="truncate text-xs text-gl-muted">
                  {[r.site, `${counts[r.userId]} on record`].filter(Boolean).join('  ·  ')}
                </span>
              </span>
              {confirmId === r.id ? (
                <button type="button" onClick={() => remove(r.id)} className="shrink-0 rounded-full bg-gl-red px-3 py-1.5 text-xs font-semibold text-white">
                  Remove
                </button>
              ) : (
                <button type="button" onClick={() => setConfirmId(r.id)} aria-label="Remove record" className="shrink-0 p-1 text-gl-subtle hover:text-gl-fg">
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            {r.reason && <p className="text-[15px] text-gl-fg/90">{r.reason}</p>}
            <p className="text-xs text-gl-subtle">
              {[new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), r.by ? `by ${r.by}` : null].filter(Boolean).join('  ·  ')}
            </p>
          </Surface>
        ))
      )}
      <AddSheet open={adding} onClose={() => setAdding(false)} people={people} />
    </div>
  )
}
