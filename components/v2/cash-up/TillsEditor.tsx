'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Check, Pencil, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CASH_UP_VENUES, type Venue } from '@/lib/v2/cash-up'
import { VENUES } from '@/components/v2/calendar/EventArt'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { TextInput } from '@/components/v2/ui/form'
import type { Till } from '@/types/database'

async function send(method: 'POST' | 'PATCH', body: object): Promise<string | null> {
  const res = await fetch('/api/cash-up/tills', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null)
  if (res?.ok) return null
  const data = await res?.json().catch(() => null)
  return data?.error ?? 'That didn’t save. Try again.'
}

const iconButton = 'flex size-9 shrink-0 items-center justify-center rounded-[10px] text-gl-muted transition-colors hover:bg-white/[0.06] hover:text-gl-fg disabled:opacity-30'

function TillRow({ till, first, last, onMove }: { till: Till; first: boolean; last: boolean; onMove: (dir: -1 | 1) => void }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(till.name)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function patch(changes: Partial<Pick<Till, 'name' | 'active'>>) {
    setBusy(true)
    setError(null)
    const err = await send('PATCH', { id: till.id, ...changes })
    setBusy(false)
    if (err) return setError(err)
    setEditing(false)
    router.refresh()
  }

  return (
    <li className="flex flex-col gap-1 px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        {editing ? (
          <form
            className="flex min-w-0 flex-1 items-center gap-1.5"
            onSubmit={e => {
              e.preventDefault()
              patch({ name: name.trim() })
            }}
          >
            <TextInput autoFocus value={name} onChange={e => setName(e.target.value)} maxLength={40} className="py-2.5" aria-label="Till name" />
            <button type="submit" disabled={busy} className={cn(iconButton, 'text-gl-green')} aria-label="Save name">
              <Check className="size-5" />
            </button>
          </form>
        ) : (
          <>
            <span className={cn('min-w-0 flex-1 truncate pl-1 text-[15px] font-semibold', till.active ? 'text-gl-fg' : 'text-gl-subtle')}>{till.name}</span>
            {till.active && (
              <>
                <button type="button" disabled={first || busy} onClick={() => onMove(-1)} className={iconButton} aria-label={`Move ${till.name} up`}>
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" disabled={last || busy} onClick={() => onMove(1)} className={iconButton} aria-label={`Move ${till.name} down`}>
                  <ArrowDown className="size-4" />
                </button>
                <button type="button" onClick={() => setEditing(true)} className={iconButton} aria-label={`Rename ${till.name}`}>
                  <Pencil className="size-4" />
                </button>
              </>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => patch({ active: !till.active })}
              className="shrink-0 rounded-full border border-gl-hairline px-3 py-1.5 text-xs font-semibold text-gl-muted hover:text-gl-fg"
            >
              {till.active ? 'Retire' : 'Bring back'}
            </button>
          </>
        )}
      </div>
      {error && <p className="pl-1 text-[13px] text-gl-red">{error}</p>}
    </li>
  )
}

function VenueTills({ venue, tills }: { venue: Venue; tills: Till[] }) {
  const router = useRouter()
  const art = VENUES.find(v => v.key === venue)!
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const active = tills.filter(t => t.active)
  const retired = tills.filter(t => !t.active)

  async function add() {
    if (!name.trim()) return setError('Give the till a name.')
    setBusy(true)
    setError(null)
    const err = await send('POST', { venue, name: name.trim() })
    setBusy(false)
    if (err) return setError(err)
    setName('')
    router.refresh()
  }

  // Swap with the neighbour, then renumber the whole venue so the order is always clean
  async function move(index: number, dir: -1 | 1) {
    const order = [...active]
    const [t] = order.splice(index, 1)
    order.splice(index + dir, 0, t)
    setBusy(true)
    const errors = await Promise.all(order.map((till, i) => (till.sortOrder === i ? null : send('PATCH', { id: till.id, sortOrder: i }))))
    setBusy(false)
    setError(errors.find(Boolean) ?? null)
    router.refresh()
  }

  return (
    <section>
      <SectionLabel className="text-gl-fg" aside={`${active.length} till${active.length === 1 ? '' : 's'}`}>
        <span className="flex items-center gap-2">
          <img src={art.sticker} alt="" width={18} height={18} className="size-[18px]" />
          {art.name}
        </span>
      </SectionLabel>
      <Surface className={cn(busy && 'opacity-70')}>
        {active.length > 0 && (
          <ul className="divide-y divide-gl-hairline">
            {active.map((t, i) => (
              <TillRow key={t.id} till={t} first={i === 0} last={i === active.length - 1} onMove={dir => move(i, dir)} />
            ))}
          </ul>
        )}
        <form
          className={cn('flex items-center gap-2 p-3', active.length > 0 && 'border-t border-gl-hairline')}
          onSubmit={e => {
            e.preventDefault()
            add()
          }}
        >
          <TextInput value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder={active.length ? 'Add another till' : 'e.g. Main bar'} className="py-2.5" aria-label={`New till at ${art.name}`} />
          <button
            type="submit"
            disabled={busy}
            className="flex shrink-0 items-center gap-1.5 rounded-[12px] bg-gl-yellow px-3.5 py-2.5 text-sm font-semibold text-gl-ink disabled:opacity-60"
          >
            <Plus className="size-4" strokeWidth={2.6} /> Add
          </button>
        </form>
        {error && <p className="px-4 pb-3 text-[13px] text-gl-red">{error}</p>}
        {retired.length > 0 && (
          <div className="border-t border-gl-hairline">
            <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-[0.08em] text-gl-subtle">Retired</p>
            <ul>
              {retired.map(t => (
                <TillRow key={t.id} till={t} first last onMove={() => {}} />
              ))}
            </ul>
          </div>
        )}
      </Surface>
    </section>
  )
}

/** Manage › Cash up › Tills: how many tills each venue has, and what they're called. */
export function TillsEditor({ tills }: { tills: Till[] }) {
  return (
    <div className="flex flex-col gap-6">
      {CASH_UP_VENUES.map(v => (
        <VenueTills key={v} venue={v} tills={tills.filter(t => t.venue === v)} />
      ))}
    </div>
  )
}
