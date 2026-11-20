'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar, Surface } from '@/components/v2/ui/primitives'

export interface Nominee {
  id: string
  name: string
  site: string | null
}

/** Figma: Employee of the Month "Pick one" (62:616) and the yellow vote button (62:645). */
export function EotmVote({
  nominees,
  currentVote,
}: {
  nominees: Nominee[]
  currentVote: { nomineeId: string; reason: string | null } | null
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<string | null>(currentVote?.nomineeId ?? null)
  const [reason, setReason] = useState(currentVote?.reason ?? '')
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q ? nominees.filter(n => n.name.toLowerCase().includes(q)) : nominees
    // Keep the current pick at the top so it is always visible
    return selected ? [...list.filter(n => n.id === selected), ...list.filter(n => n.id !== selected)] : list
  }, [nominees, query, selected])

  const chosen = nominees.find(n => n.id === selected) ?? null
  const unchanged = currentVote?.nomineeId === selected && (currentVote?.reason ?? '') === reason.trim()

  async function submit() {
    if (!chosen) return
    if (!reason.trim()) {
      setError(`Add a line on why ${chosen.name.split(' ')[0]} deserves it.`)
      return
    }
    setSaving(true)
    setError(null)
    const res = await fetch('/api/employee-votes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nomineeId: chosen.id, reason: reason.trim() }),
    }).catch(() => null)
    setSaving(false)
    if (!res?.ok) {
      const data = await res?.json().catch(() => null)
      setError(data?.error ?? 'Your vote didn’t go through. Try again.')
      return
    }
    setSaved(true)
    router.refresh()
  }

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gl-muted">{currentVote ? 'Your vote' : 'Pick one'}</p>
        {saved && <p className="text-sm font-semibold text-gl-green">Vote saved</p>}
      </div>

      {nominees.length > 6 && (
        <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
          <Search className="size-[18px] shrink-0 text-gl-subtle" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search staff"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none"
          />
        </label>
      )}

      <div role="radiogroup" aria-label="Staff" className="flex flex-col gap-2.5">
        {filtered.map(n => {
          const on = n.id === selected
          return (
            <button
              key={n.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                setSelected(n.id)
                setSaved(false)
              }}
              className={cn(
                'flex items-center gap-3 rounded-[18px] bg-gl-surface p-3.5 text-left transition-colors',
                on ? 'border-2 border-gl-fg' : 'border border-gl-hairline hover:border-white/15'
              )}
            >
              <Avatar name={n.name} className="size-12 text-base font-bold" />
              <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <span className="truncate text-base font-semibold tracking-[-0.01em] text-gl-fg">{n.name}</span>
                <span className="truncate text-[13px] text-gl-muted">{['Staff', n.site].filter(Boolean).join('  ·  ')}</span>
              </span>
              <span
                className={cn(
                  'flex size-[22px] shrink-0 items-center justify-center rounded-full border',
                  on ? 'border-gl-fg bg-gl-fg text-gl-ink' : 'border-gl-subtle'
                )}
              >
                {on && <Check className="size-3.5" strokeWidth={3} />}
              </span>
            </button>
          )
        })}
        {filtered.length === 0 && (
          <Surface className="px-4 py-5 text-[15px] text-gl-muted">No one matches that search.</Surface>
        )}
      </div>

      {chosen && (
        <label className="flex flex-col gap-1.5 pt-2">
          <span className="text-sm font-semibold text-gl-muted">Why {chosen.name.split(' ')[0]}?</span>
          <textarea
            value={reason}
            onChange={e => {
              setReason(e.target.value)
              setSaved(false)
            }}
            rows={3}
            maxLength={500}
            placeholder="One line is plenty."
            className="resize-none rounded-[14px] border border-gl-hairline bg-gl-surface px-4 py-3 text-[15px] leading-[22px] text-gl-fg placeholder:text-gl-subtle focus:border-white/25 focus:outline-none"
          />
        </label>
      )}

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      {chosen && (
        <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
          <button
            type="button"
            onClick={submit}
            disabled={saving || unchanged}
            className="w-full rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-50"
          >
            {saving
              ? 'Saving…'
              : unchanged
                ? `You voted for ${chosen.name.split(' ')[0]}`
                : `${currentVote ? 'Change vote to' : 'Vote for'} ${chosen.name.split(' ')[0]}`}
          </button>
        </div>
      )}
    </section>
  )
}
