'use client'

/* eslint-disable @next/next/no-img-element -- photos from Supabase storage */
import { useMemo, useState } from 'react'
import { AlertTriangle, Check, Search, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'

export interface BarredRow {
  id: string
  name: string | null
  imageUrl: string | null
  reason: string
  barDurationValue: number
  barDurationUnit: string
  barEndDate: string
  createdAt: string
}

function until(p: BarredRow) {
  if (p.barDurationUnit === 'life') return { label: 'Permanent', className: 'bg-gl-red/[0.16] text-gl-red' }
  const d = new Date(p.barEndDate)
  return {
    label: `Until ${d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`,
    className: 'bg-gl-amber/[0.16] text-gl-amber',
  }
}

/** Same terms as the V1 BarredDisclaimerModal; acceptance is logged by the API. */
function Disclaimer({ onAccepted }: { onAccepted: () => void }) {
  const [ack, setAck] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function accept() {
    setBusy(true)
    setError(null)
    const res = await fetch('/api/barred/disclaimer-accept', { method: 'POST' }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError('Couldn’t record that. Try again.')
    onAccepted()
  }

  return (
    <Surface className="flex flex-col gap-4 rounded-[22px] p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="size-7 shrink-0 text-gl-red" />
        <div>
          <h2 className="text-xl font-bold text-gl-fg">Confidential. Read before continuing.</h2>
          <p className="text-sm text-gl-muted">You must accept to see the barred list.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 text-[15px] leading-[22px] text-gl-muted [&_strong]:text-gl-fg">
        <p>
          <strong>This is GDPR-protected and highly sensitive information.</strong> It is <strong>not for public viewing</strong> and
          must not be shared casually, posted online, or discussed outside authorised work needs.
        </p>
        <p>
          Having access to this list does <strong>not</strong> authorise copying, screenshots, forwarding, or any other misuse. Misuse
          may breach data protection law, employment terms, and company policy and could result in disciplinary action and instant
          dismissal.
        </p>
        <p>
          By accepting below, you confirm you understand these risks and will use this data only for legitimate business purposes.{' '}
          <strong>Gaitens Leisure Group is not liable for misuse</strong> of this information by you or by anyone who obtains access
          through your account or device.
        </p>
      </div>
      <button
        type="button"
        role="checkbox"
        aria-checked={ack}
        onClick={() => setAck(a => !a)}
        className="flex items-start gap-3 rounded-[14px] border border-gl-hairline bg-gl-raised/60 p-3.5 text-left"
      >
        <span className={cn('mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border-2', ack ? 'border-gl-fg bg-gl-fg text-gl-ink' : 'border-gl-subtle')}>
          {ack && <Check className="size-4" strokeWidth={3} />}
        </span>
        <span className="text-sm text-gl-fg">I have read and understand the above. I accept responsibility for how I use this information.</span>
      </button>
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={accept}
        disabled={!ack || busy}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-40"
      >
        {busy ? 'Saving…' : 'I accept'}
      </button>
    </Surface>
  )
}

/** Figma: Manage · Barred list (63:654), behind the confidentiality disclaimer. */
export function BarredScreen({ people }: { people: BarredRow[] }) {
  const [accepted, setAccepted] = useState(false)
  const [q, setQ] = useState('')
  const [view, setView] = useState<'active' | 'past'>('active')
  const [openId, setOpenId] = useState<string | null>(null)
  const today = new Date().toISOString().split('T')[0]

  const shown = useMemo(() => {
    const query = q.trim().toLowerCase()
    return people
      .filter(p => (view === 'active' ? p.barDurationUnit === 'life' || p.barEndDate >= today : p.barDurationUnit !== 'life' && p.barEndDate < today))
      .filter(p => !query || `${p.name ?? ''} ${p.reason}`.toLowerCase().includes(query))
  }, [people, q, view, today])

  if (!accepted) return <Disclaimer onAccepted={() => setAccepted(true)} />
  const open = people.find(p => p.id === openId) ?? null

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
        <Search className="size-[18px] shrink-0 text-gl-subtle" />
        <input
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search by name or reason"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none"
        />
      </label>
      <div className="flex gap-2">
        {(['active', 'past'] as const).map(v => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={cn(
              'rounded-full border px-3.5 py-[7px] text-[13px] font-semibold capitalize',
              view === v ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
            )}
          >
            {v === 'active' ? 'Barred now' : 'Bar ended'}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <Surface className="px-4 py-5 text-[15px] text-gl-muted">No one here.</Surface>
      ) : (
        <Surface>
          <ul className="divide-y divide-gl-hairline">
            {shown.map(p => {
              const u = until(p)
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => setOpenId(p.id)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]">
                    <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gl-raised text-gl-subtle">
                      {p.imageUrl ? <img src={p.imageUrl} alt="" className="size-full object-cover" /> : <UserRound className="size-6" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-base font-semibold text-gl-fg">{p.name || 'Name not known'}</span>
                      <span className="truncate text-[13px] text-gl-muted">{p.reason}</span>
                    </span>
                    <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold', u.className)}>{u.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Surface>
      )}

      <Sheet open={open != null} onClose={() => setOpenId(null)} labelledBy="barred-title" header={<span />}>
        {open && (
          <div className="flex flex-col gap-3 px-1">
            {open.imageUrl && <img src={open.imageUrl} alt="" className="max-h-[360px] w-full rounded-[18px] object-cover" />}
            <h2 id="barred-title" className="text-2xl font-bold text-gl-fg">
              {open.name || 'Name not known'}
            </h2>
            <span className={cn('self-start rounded-full px-2.5 py-1 text-xs font-semibold', until(open).className)}>{until(open).label}</span>
            <p className="text-[15px] text-gl-fg">{open.reason}</p>
            <p className="text-xs text-gl-subtle">
              Barred {new Date(open.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        )}
      </Sheet>
    </div>
  )
}
