'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Coffee, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatMs, openBreak, shiftBreakMs, shiftWorkedMs } from '@/lib/maintenance-hours'
import type { MaintenanceShift } from '@/types/database'

export function getLocation(): Promise<{ lat: number | null; lng: number | null; accuracy: number | null }> {
  return new Promise(resolve => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve({ lat: null, lng: null, accuracy: null })
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      () => resolve({ lat: null, lng: null, accuracy: null }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  })
}

function clock(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })
}

/**
 * Figma: Maintenance today shift card (125:1641) and the Home maintenance card (125:1440).
 * Same calls as the V1 MaintenanceDashboard: clock in with location, breaks, then clock out.
 */
export function ShiftCard({ shift, compact = false, stats }: { shift: MaintenanceShift | null; compact?: boolean; stats?: ReactNode }) {
  const router = useRouter()
  const [, tick] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!shift) return
    const t = setInterval(() => tick(n => n + 1), 30_000)
    return () => clearInterval(t)
  }, [shift])

  async function post(body: object, fallback: string) {
    setBusy(true)
    setError(null)
    const res = await fetch('/api/maintenance/shifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? fallback)
    router.refresh()
  }

  const onBreak = openBreak(shift)
  const breakMs = shift ? shiftBreakMs(shift) : 0
  const located = shift?.clockInLat != null

  return (
    <div className="relative overflow-hidden rounded-[22px] border border-gl-hairline bg-gradient-to-br from-[#0f2a1d] to-gl-surface p-[18px]">
      {compact && (
        <div className="flex items-center justify-between pb-2">
          <span className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-green">Maintenance</span>
          <Link href="/maintenance" className="text-sm text-gl-muted hover:text-gl-fg">
            Open ›
          </Link>
        </div>
      )}
      {shift ? (
        <>
          <p className="flex items-center gap-1.5 text-sm text-gl-green">
            <span className={cn('size-2 rounded-full', onBreak ? 'bg-gl-amber' : 'bg-gl-green')} />
            {onBreak ? `On a break since ${clock(onBreak.startAt)}` : `On shift since ${clock(shift.clockInAt)}`}
          </p>
          <div className={cn('flex gap-3', compact ? 'items-center justify-between pt-1' : 'flex-col')}>
            <p className="font-display text-[44px] font-black leading-[48px] text-gl-fg">{formatMs(shiftWorkedMs(shift))}</p>
            {!compact && (
              <p className="flex items-center gap-1.5 text-[13px] text-gl-muted">
                <MapPin className="size-3.5" />
                {[located ? 'Clocked in with location' : 'No location', breakMs ? `${formatMs(breakMs)} on breaks` : 'no breaks yet'].join('  ·  ')}
              </p>
            )}
            <div className={cn('flex gap-2.5', !compact && 'pt-1')}>
              {compact ? (
                <>
                  <button type="button" disabled={busy} onClick={() => post({ action: onBreak ? 'end_break' : 'start_break' }, 'Break didn’t update')} className="rounded-[12px] bg-gl-raised px-3.5 py-2.5 text-sm font-semibold text-gl-fg disabled:opacity-60">
                    {onBreak ? 'End break' : 'Break'}
                  </button>
                  <Link href="/maintenance/clock-out" className="rounded-[12px] bg-gl-yellow px-3.5 py-2.5 text-sm font-semibold text-gl-ink">
                    Clock out
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/maintenance/clock-out" className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-center text-base font-semibold text-gl-ink">
                    Clock out
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => post({ action: onBreak ? 'end_break' : 'start_break' }, 'Break didn’t update')}
                    className="flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-gl-raised px-4 py-[15px] text-base font-semibold text-gl-fg disabled:opacity-60"
                  >
                    <Coffee className="size-[18px]" />
                    {onBreak ? 'End break' : 'Break'}
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[15px] text-gl-muted">You&apos;re not clocked in.</p>
          <button
            type="button"
            disabled={busy}
            onClick={async () => post({ action: 'clock_in', ...(await getLocation()) }, 'Couldn’t clock in')}
            className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60"
          >
            {busy ? 'Clocking in…' : 'Clock in'}
          </button>
          <p className="text-xs text-gl-subtle">Your location is saved with the clock-in.</p>
        </div>
      )}
      {stats}
      {error && <p className="pt-2 text-[13px] text-gl-red">{error}</p>}
    </div>
  )
}
