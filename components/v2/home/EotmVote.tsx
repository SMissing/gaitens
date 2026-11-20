'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Search, Vote } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar, IconTile, Surface } from '@/components/v2/ui/primitives'

export interface Nominee {
  id: string
  name: string
  site: string | null
}

/**
 * Figma: Employee of the Month "Pick one" (62:616) and the yellow vote button (62:645).
 * Your current vote sits in a card at the top. Picking someone opens the reason box right under
 * them (not at the bottom of a long list), and the button says what it still needs.
 */
export function EotmVote({
  nominees,
  currentVote,
}: {
  nominees: Nominee[]
  currentVote: { nomineeId: string; reason: string | null; nomineeName: string | null } | null
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const reasonRef = useRef<HTMLTextAreaElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? nominees.filter(n => n.name.toLowerCase().includes(q)) : nominees
  }, [nominees, query])

  const chosen = nominees.find(n => n.id === selected) ?? null
  const first = chosen?.name.split(' ')[0] ?? ''
  const votedName = currentVote ? (nominees.find(n => n.id === currentVote.nomineeId)?.name ?? currentVote.nomineeName ?? 'someone') : null
  const sameAsCurrent = Boolean(currentVote && chosen && currentVote.nomineeId === chosen.id && (currentVote.reason ?? '') === reason.trim())

  function pick(n: Nominee) {
    setSelected(n.id)
    setSaved(false)
    setError(null)
    // Keep their reason if they're re-picking the person they already voted for
    setReason(currentVote?.nomineeId === n.id ? (currentVote.reason ?? '') : '')
    // Bring the reason box into view and ready to type
    requestAnimationFrame(() => {
      reasonRef.current?.focus({ preventScroll: true })
      reasonRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
  }

  async function submit() {
    if (!chosen) return
    if (!reason.trim()) {
      setError(`Add a line on why ${first} deserves it.`)
      reasonRef.current?.focus()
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
    setSelected(null)
    router.refresh()
  }

  return (
    <section className="flex flex-col gap-2.5">
      {currentVote && (
        <Surface className={cn('flex flex-col gap-2 p-4', saved && 'border-gl-green/40')}>
          <span className="flex items-center gap-3">
            <IconTile className="bg-gl-green/[0.16] text-gl-green">
              <Vote />
            </IconTile>
            <span className="flex min-w-0 flex-col">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-gl-green">{saved ? 'Vote saved' : 'Your vote this month'}</span>
              <span className="truncate text-base font-semibold text-gl-fg">{votedName}</span>
            </span>
          </span>
          {currentVote.reason && <p className="text-[14px] leading-5 text-gl-muted">&ldquo;{currentVote.reason}&rdquo;</p>}
          <p className="text-xs text-gl-subtle">You can change it any time before voting closes. Pick someone below.</p>
        </Surface>
      )}

      <p className="pt-1 text-sm font-semibold text-gl-muted">{currentVote ? 'Change your vote' : 'Pick one'}</p>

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
          const isCurrent = currentVote?.nomineeId === n.id
          return (
            <div key={n.id} className={cn('rounded-[18px] bg-gl-surface', on ? 'border-2 border-gl-fg' : 'border border-gl-hairline')}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pick(n)}
                className="flex w-full items-center gap-3 p-3.5 text-left"
              >
                <Avatar name={n.name} className="size-12 text-base font-bold" />
                <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                  <span className="truncate text-base font-semibold tracking-[-0.01em] text-gl-fg">{n.name}</span>
                  <span className="truncate text-[13px] text-gl-muted">
                    {[isCurrent ? 'Your vote' : 'Staff', n.site].filter(Boolean).join('  ·  ')}
                  </span>
                </span>
                <span
                  className={cn(
                    'flex size-[22px] shrink-0 items-center justify-center rounded-full border',
                    on || (isCurrent && !selected) ? 'border-gl-fg bg-gl-fg text-gl-ink' : 'border-gl-subtle'
                  )}
                >
                  {(on || (isCurrent && !selected)) && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>

              {on && (
                <div className="flex flex-col gap-2.5 px-3.5 pb-3.5">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-semibold text-gl-muted">Why {first}?</span>
                    <textarea
                      ref={reasonRef}
                      value={reason}
                      onChange={e => {
                        setReason(e.target.value)
                        setError(null)
                      }}
                      rows={3}
                      maxLength={500}
                      placeholder="One line is plenty."
                      className="resize-none rounded-[14px] border border-gl-hairline bg-gl-ink px-4 py-3 text-[15px] leading-[22px] text-gl-fg placeholder:text-gl-subtle focus:border-white/25 focus:outline-none"
                    />
                  </label>
                  {error && <p className="text-[13px] text-gl-red">{error}</p>}
                  <button
                    type="button"
                    onClick={submit}
                    disabled={saving || sameAsCurrent}
                    className="w-full rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-50"
                  >
                    {saving
                      ? 'Saving…'
                      : sameAsCurrent
                        ? `You already voted for ${first}`
                        : !reason.trim()
                          ? `Add a reason to vote for ${first}`
                          : `${currentVote ? 'Change vote to' : 'Vote for'} ${first}`}
                  </button>
                </div>
              )}
            </div>
          )
        })}
        {filtered.length === 0 && <Surface className="px-4 py-5 text-[15px] text-gl-muted">No one matches that search.</Surface>}
      </div>
    </section>
  )
}
