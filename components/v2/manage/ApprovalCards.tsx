'use client'

/* eslint-disable @next/next/no-img-element -- badge art from Supabase storage */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Award, Check } from 'lucide-react'
import { ago } from '@/lib/v2/format'
import { dayCount, rangeLabel } from '@/lib/v2/time-off'
import { Avatar, Surface } from '@/components/v2/ui/primitives'
import { TextArea } from '@/components/v2/ui/form'

const declineBtn =
  'flex-1 rounded-[14px] bg-gl-raised px-4 py-[13px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15 disabled:opacity-60'
const approveBtn =
  'flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[13px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60'

function useDecision() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  async function send(url: string, method: 'PUT' | 'PATCH', body: object, label: string) {
    setBusy(true)
    setError(null)
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    setDone(label)
    router.refresh()
  }
  return { busy, error, done, send }
}

export interface TimeOffItem {
  id: string
  name: string
  site: string | null
  startDate: string
  endDate: string
  reason: string | null
  createdAt: string
  kind: 'new_request' | 'cancellation_request'
  clashes: string[]
}

/** Figma: Approvals · time off card (63:565). */
export function TimeOffApproval({ item, canAct }: { item: TimeOffItem; canAct: boolean }) {
  const { busy, error, done, send } = useDecision()
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')
  const days = dayCount(item.startDate, item.endDate)

  if (done) {
    return <Surface className="px-4 py-4 text-[15px] font-semibold text-gl-muted">{`${item.name.split(' ')[0]}: ${done}`}</Surface>
  }

  return (
    <Surface className="flex flex-col gap-3 rounded-[20px] p-4">
      <div className="flex items-center gap-3">
        <Avatar name={item.name} className="size-10 text-sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-base font-semibold text-gl-fg">{item.name}</span>
          <span className="truncate text-xs text-gl-muted">{item.site ?? 'No venue set'}</span>
        </span>
        <span suppressHydrationWarning className="shrink-0 text-xs text-gl-subtle">
          {ago(item.createdAt)}
        </span>
      </div>
      {item.kind === 'cancellation_request' && (
        <span className="self-start rounded-full bg-gl-amber/[0.16] px-2.5 py-1 text-[11px] font-semibold text-gl-amber">
          Wants to cancel this approved time off
        </span>
      )}
      <div>
        <p className="text-xl font-bold tracking-[-0.02em] text-gl-fg">{rangeLabel(item.startDate, item.endDate, true)}</p>
        <p className="text-[13px] text-gl-muted">
          {days} {days === 1 ? 'day' : 'days'}
          {item.reason && `  ·  ${item.reason}`}
        </p>
      </div>
      {item.clashes.length > 0 && item.kind === 'new_request' && (
        <p className="flex items-center gap-2 rounded-xl bg-gl-amber/[0.12] px-3 py-2 text-[13px] text-gl-amber">
          <span className="size-1.5 shrink-0 rounded-full bg-gl-amber" />
          Clashes with {item.clashes.slice(0, 3).join(', ')}
          {item.clashes.length > 3 && ` and ${item.clashes.length - 3} more`}, already off
        </p>
      )}
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      {!canAct ? (
        <p className="text-xs text-gl-subtle">Only the time off approver can approve or decline this.</p>
      ) : item.kind === 'cancellation_request' ? (
        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => send(`/api/holidays/requests/${item.id}/cancellation-review`, 'PUT', { decision: 'reject' }, 'kept the time off')}
            className={declineBtn}
          >
            Keep it
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => send(`/api/holidays/requests/${item.id}/cancellation-review`, 'PUT', { decision: 'approve' }, 'cancelled')}
            className={approveBtn}
          >
            <Check className="size-5" strokeWidth={2.6} /> Cancel it
          </button>
        </div>
      ) : declining ? (
        <div className="flex flex-col gap-2">
          <TextArea value={reason} onChange={e => setReason(e.target.value)} rows={2} placeholder="Why? (they'll see this)" aria-label="Reason" />
          <div className="flex gap-2.5">
            <button type="button" onClick={() => setDeclining(false)} className={declineBtn}>
              Back
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                send(`/api/holidays/requests/${item.id}/approve`, 'PUT', { status: 'rejected', rejectionReason: reason.trim() || null }, 'declined')
              }
              className="flex-1 rounded-[14px] bg-gl-red px-4 py-[13px] text-base font-semibold text-white disabled:opacity-60"
            >
              Decline
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2.5">
          <button type="button" onClick={() => setDeclining(true)} className={declineBtn}>
            Decline
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => send(`/api/holidays/requests/${item.id}/approve`, 'PUT', { status: 'approved' }, 'approved')}
            className={approveBtn}
          >
            <Check className="size-5" strokeWidth={2.6} /> Approve
          </button>
        </div>
      )}
    </Surface>
  )
}

export interface BadgeItem {
  id: string
  name: string
  badgeName: string
  badgeImage: string | null
  description: string | null
  createdAt: string
}

export function BadgeApproval({ item }: { item: BadgeItem }) {
  const { busy, error, done, send } = useDecision()
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')

  if (done) {
    return <Surface className="px-4 py-4 text-[15px] font-semibold text-gl-muted">{`${item.badgeName} for ${item.name.split(' ')[0]}: ${done}`}</Surface>
  }

  return (
    <Surface className="flex flex-col gap-3 rounded-[20px] p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-gl-learn/50 bg-gl-learn/10 text-gl-learn">
          {item.badgeImage ? <img src={item.badgeImage} alt="" className="size-full object-cover" /> : <Award className="size-6" />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-base font-semibold text-gl-fg">{item.badgeName}</span>
          <span suppressHydrationWarning className="truncate text-xs text-gl-muted">{`${item.name}  ·  ${ago(item.createdAt)}`}</span>
        </span>
      </div>
      {item.description && <p className="text-[13px] text-gl-muted">{item.description}</p>}
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      {declining ? (
        <div className="flex flex-col gap-2">
          <TextArea value={reason} onChange={e => setReason(e.target.value)} rows={2} placeholder="Why? (they'll see this)" aria-label="Reason" />
          <div className="flex gap-2.5">
            <button type="button" onClick={() => setDeclining(false)} className={declineBtn}>
              Back
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => send(`/api/achievements/badge-requests/${item.id}`, 'PATCH', { action: 'decline', rejectionReason: reason.trim() }, 'declined')}
              className="flex-1 rounded-[14px] bg-gl-red px-4 py-[13px] text-base font-semibold text-white disabled:opacity-60"
            >
              Decline
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2.5">
          <button type="button" onClick={() => setDeclining(true)} className={declineBtn}>
            Decline
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => send(`/api/achievements/badge-requests/${item.id}`, 'PATCH', { action: 'approve' }, 'awarded')}
            className={approveBtn}
          >
            <Check className="size-5" strokeWidth={2.6} /> Award it
          </button>
        </div>
      )}
    </Surface>
  )
}
