'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'
import { dayCount, fromKey, rangeLabel, todayKey } from '@/lib/v2/time-off'
import type { HolidayRequest } from '@/types/database'

type Shown = 'pending' | 'approved' | 'taken' | 'declined' | 'cancelled' | 'cancel-requested'

function shownStatus(r: HolidayRequest, today: string): Shown {
  if (r.status === 'approved') {
    if (r.endDate < today) return 'taken'
    return r.cancellationRequestedAt ? 'cancel-requested' : 'approved'
  }
  if (r.status === 'rejected') return 'declined'
  return r.status
}

const PILL: Record<Shown, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-gl-amber/[0.16] text-gl-amber' },
  approved: { label: 'Approved', className: 'bg-gl-green/[0.14] text-gl-green' },
  taken: { label: 'Taken', className: 'bg-gl-raised text-gl-subtle' },
  declined: { label: 'Declined', className: 'bg-gl-red/[0.14] text-gl-red' },
  cancelled: { label: 'Cancelled', className: 'bg-gl-raised text-gl-subtle' },
  'cancel-requested': { label: 'Cancel asked', className: 'bg-gl-amber/[0.16] text-gl-amber' },
}

function DateTile({ date }: { date: string }) {
  const d = fromKey(date)
  return (
    <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-gl-hairline bg-gl-surface">
      <span className="font-display text-[9px] font-bold uppercase tracking-[0.1em] text-gl-subtle">
        {d.toLocaleDateString('en-GB', { month: 'short' })}
      </span>
      <span className="font-display text-[22px] font-black leading-6 text-gl-fg">{String(d.getDate()).padStart(2, '0')}</span>
    </span>
  )
}

function RequestDetail({ request, onDone }: { request: HolidayRequest; onDone: () => void }) {
  const router = useRouter()
  const shown = shownStatus(request, todayKey())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function act(path: 'withdraw' | 'request-cancellation') {
    setBusy(true)
    setError(null)
    const res = await fetch(`/api/holidays/requests/${request.id}/${path}`, { method: 'POST' }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t go through. Try again.')
    router.refresh()
    onDone()
  }

  const days = dayCount(request.startDate, request.endDate)

  return (
    <div className="flex flex-col gap-4 px-1">
      <div className="flex flex-col gap-1">
        <h2 id="request-title" className="font-display text-[28px] font-black uppercase leading-8 text-gl-fg">
          {rangeLabel(request.startDate, request.endDate, true)}
        </h2>
        <p className="text-sm text-gl-muted">
          {days} {days === 1 ? 'day' : 'days'}
        </p>
      </div>
      <span className={cn('self-start rounded-full px-2.5 py-1 text-xs font-semibold', PILL[shown].className)}>
        {PILL[shown].label}
      </span>
      {request.reason && (
        <p className="rounded-[14px] border border-gl-hairline bg-gl-surface p-3.5 text-sm text-gl-muted">{request.reason}</p>
      )}
      {request.rejectionReason && shown === 'declined' && (
        <p className="text-sm text-gl-muted">
          <span className="font-semibold text-gl-fg">Why: </span>
          {request.rejectionReason}
        </p>
      )}
      {shown === 'cancel-requested' && (
        <p className="text-sm text-gl-muted">You&apos;ve asked to cancel this. A manager will sort it.</p>
      )}
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      {shown === 'pending' && (
        <button
          type="button"
          onClick={() => act('withdraw')}
          disabled={busy}
          className="rounded-[14px] bg-gl-raised px-4 py-[13px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15 disabled:opacity-60"
        >
          {busy ? 'Withdrawing…' : 'Withdraw request'}
        </button>
      )}
      {shown === 'approved' && (
        <button
          type="button"
          onClick={() => act('request-cancellation')}
          disabled={busy}
          className="rounded-[14px] bg-gl-raised px-4 py-[13px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15 disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Ask to cancel'}
        </button>
      )}
    </div>
  )
}

/** Figma: Time off · requests (50:174), "Your requests" list. */
export function TimeOffRequests({ requests, limit }: { requests: HolidayRequest[]; limit?: number }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const today = todayKey()
  const open = requests.find(r => r.id === openId) ?? null
  const shown = limit ? requests.slice(0, limit) : requests

  if (requests.length === 0) {
    return <Surface className="px-4 py-5 text-[15px] text-gl-muted">No requests yet.</Surface>
  }

  return (
    <>
      <ul className="divide-y divide-gl-hairline">
        {shown.map(r => {
          const s = shownStatus(r, today)
          const days = dayCount(r.startDate, r.endDate)
          return (
            <li key={r.id}>
              <button type="button" onClick={() => setOpenId(r.id)} className="flex w-full items-center gap-3.5 py-3.5 text-left">
                <DateTile date={r.startDate} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-base font-semibold tracking-[-0.01em] text-gl-fg">
                    {rangeLabel(r.startDate, r.endDate, true)}
                  </span>
                  <span className="truncate text-[13px] text-gl-muted">
                    {[`${days} ${days === 1 ? 'day' : 'days'}`, r.reason].filter(Boolean).join('  ·  ')}
                  </span>
                </span>
                <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', PILL[s].className)}>
                  {PILL[s].label}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <Sheet open={open != null} onClose={() => setOpenId(null)} labelledBy="request-title" header={<span />}>
        {open && <RequestDetail key={open.id} request={open} onDone={() => setOpenId(null)} />}
      </Sheet>
    </>
  )
}
