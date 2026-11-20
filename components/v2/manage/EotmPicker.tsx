'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/v2/ui/primitives'

export interface Tally {
  id: string
  name: string
  site: string | null
  votes: number
  reason: string | null
}

function Pick({ title, hint, list, value, onChange }: { title: string; hint: string; list: Tally[]; value: string | null; onChange: (id: string) => void }) {
  const max = Math.max(1, ...list.map(t => t.votes))
  return (
    <section className="flex flex-col gap-2.5">
      <div>
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">{title}</h2>
        <p className="text-xs text-gl-muted">{hint}</p>
      </div>
      {list.length === 0 ? (
        <p className="rounded-[18px] border border-gl-hairline bg-gl-surface px-4 py-5 text-[15px] text-gl-muted">No votes yet.</p>
      ) : (
        list.map(t => {
          const on = value === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(t.id)}
              className={cn('flex flex-col gap-2.5 rounded-[18px] bg-gl-surface p-3.5 text-left', on ? 'border-2 border-gl-fg' : 'border border-gl-hairline')}
            >
              <span className="flex items-center gap-3">
                <Avatar name={t.name} className="size-10 text-sm" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base font-semibold text-gl-fg">{t.name}</span>
                  <span className="truncate text-xs text-gl-muted">{t.site ?? 'No venue'}</span>
                </span>
                <span className="flex flex-col items-end">
                  <span className="font-display text-2xl font-black leading-6 text-gl-fg">{t.votes}</span>
                  <span className="text-[11px] text-gl-subtle">votes</span>
                </span>
              </span>
              <span className="h-1 overflow-hidden rounded-full bg-gl-raised">
                <span className={cn('block h-full rounded-full', on ? 'bg-gradient-to-r from-gl-you to-gl-manage' : 'bg-gl-subtle')} style={{ width: `${(t.votes / max) * 100}%` }} />
              </span>
              {t.reason && <span className="text-[13px] text-gl-fg/85">&ldquo;{t.reason}&rdquo;</span>}
            </button>
          )
        })
      )}
    </section>
  )
}

/** Figma: Manage · Pick Employee of the Month (74:1102). Two winners: a staff pick and a manager pick. */
export function EotmPicker({ month, staff, managers, current }: { month: string; staff: Tally[]; managers: Tally[]; current: { staff: string | null; manager: string | null } }) {
  const router = useRouter()
  const [staffPick, setStaffPick] = useState<string | null>(current.staff ?? staff[0]?.id ?? null)
  const [managerPick, setManagerPick] = useState<string | null>(current.manager ?? managers[0]?.id ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function crown() {
    if (!staffPick || !managerPick) return setError('Pick both winners.')
    setBusy(true)
    setError(null)
    const res = await fetch('/api/employee-winners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffPickUserId: staffPick, managerPickUserId: managerPick, month }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    setDone(true)
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      <Pick title="Staff pick" hint="Votes from staff." list={staff} value={staffPick} onChange={setStaffPick} />
      <Pick title="Manager pick" hint="Votes from managers and admins." list={managers} value={managerPick} onChange={setManagerPick} />
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      {done && <p className="text-[15px] font-semibold text-gl-green">Winners saved. They show on everyone&apos;s Home.</p>}
      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        <button type="button" onClick={crown} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
          <Trophy className="size-5" />
          {busy ? 'Saving…' : current.staff ? 'Update winners' : 'Crown the winners'}
        </button>
      </div>
    </div>
  )
}
