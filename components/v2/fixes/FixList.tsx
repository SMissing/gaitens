'use client'

/* eslint-disable @next/next/no-img-element -- photos from Supabase storage */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, ChevronRight, Wrench } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ago } from '@/lib/v2/format'
import { FIX_STATUS, URGENCY, type FixRequest, type FixStatus } from '@/lib/v2/fixes'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'
import { TextArea, TextInput } from '@/components/v2/ui/form'

function FixDetail({ fix, canWork, onDone }: { fix: FixRequest; canWork: boolean; onDone: () => void }) {
  const router = useRouter()
  const [bookedFor, setBookedFor] = useState(fix.bookedFor ?? '')
  const [notes, setNotes] = useState(fix.notes ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function update(status: FixStatus) {
    setBusy(true)
    setError(false)
    const res = await fetch(`/api/maintenance/requests/${fix.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, bookedFor: status === 'booked' ? bookedFor || null : fix.bookedFor, notes: notes.trim() || null }),
    }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(true)
    router.refresh()
    onDone()
  }

  return (
    <div className="flex flex-col gap-3 px-1">
      <div className="flex items-center gap-2">
        <span className={cn('flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold', URGENCY[fix.urgency].className)}>
          <span className={cn('size-1.5 rounded-full', URGENCY[fix.urgency].dot)} />
          {URGENCY[fix.urgency].listLabel}
        </span>
        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', FIX_STATUS[fix.status].className)}>
          {FIX_STATUS[fix.status].label}
        </span>
      </div>
      <h2 id="fix-title" className="text-xl font-bold tracking-[-0.02em] text-gl-fg">
        {fix.title}
      </h2>
      <p suppressHydrationWarning className="text-[13px] text-gl-muted">
        {[fix.venue, fix.spot, fix.requesterName, ago(fix.createdAt)].filter(Boolean).join('  ·  ')}
      </p>
      {fix.photoUrl && (
        <a href={fix.photoUrl} target="_blank" rel="noreferrer" className="overflow-hidden rounded-[14px] border border-gl-hairline">
          <img src={fix.photoUrl} alt="" className="max-h-[320px] w-full object-cover" />
        </a>
      )}
      {fix.bookedFor && fix.status === 'booked' && (
        <p className="text-sm text-gl-learn">
          Booked for {new Date(`${fix.bookedFor}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      )}
      {!canWork && fix.notes && <p className="rounded-[14px] bg-gl-surface p-3 text-sm text-gl-muted">{fix.notes}</p>}

      {canWork && (
        <div className="flex flex-col gap-2.5 pt-1">
          <TextArea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Notes (parts needed, who's on it)" aria-label="Notes" />
          {fix.status !== 'done' && (
            <div className="flex gap-2">
              <TextInput type="date" value={bookedFor} onChange={e => setBookedFor(e.target.value)} aria-label="Book for" className="flex-1" />
              <button
                type="button"
                onClick={() => update('booked')}
                disabled={busy || !bookedFor}
                className="rounded-[14px] bg-gl-raised px-4 text-[15px] font-semibold text-gl-fg disabled:opacity-50"
              >
                Book
              </button>
            </div>
          )}
          {error && <p className="text-[13px] text-gl-red">That didn&apos;t save. Try again.</p>}
          {fix.status === 'done' ? (
            <button type="button" onClick={() => update('open')} disabled={busy} className="rounded-[14px] bg-gl-raised px-4 py-[13px] text-base font-semibold text-gl-fg">
              Reopen
            </button>
          ) : (
            <button
              type="button"
              onClick={() => update('done')}
              disabled={busy}
              className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60"
            >
              Mark as fixed
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Figma: Maintenance · requests rows (126:1507). */
export function FixList({ fixes, canWork, empty }: { fixes: FixRequest[]; canWork: boolean; empty: string }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = fixes.find(f => f.id === openId) ?? null

  if (fixes.length === 0) return <Surface className="px-4 py-5 text-[15px] text-gl-muted">{empty}</Surface>

  return (
    <>
      <div className="flex flex-col gap-2.5">
        {fixes.map(fix => (
          <button key={fix.id} type="button" onClick={() => setOpenId(fix.id)} className="text-left">
            <Surface className="flex items-center gap-3.5 p-3 transition-colors hover:border-white/15">
              <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gl-raised text-gl-muted">
                {fix.photoUrl ? (
                  <>
                    <img src={fix.photoUrl} alt="" className="absolute inset-0 size-full object-cover" />
                    <Camera className="absolute bottom-1 left-1 size-3.5 text-white drop-shadow" />
                  </>
                ) : (
                  <Wrench className="size-5" />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-center gap-1.5">
                  <span className={cn('flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold', URGENCY[fix.urgency].className)}>
                    <span className={cn('size-1.5 rounded-full', URGENCY[fix.urgency].dot)} />
                    {URGENCY[fix.urgency].listLabel}
                  </span>
                  {fix.status !== 'open' && (
                    <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', FIX_STATUS[fix.status].className)}>
                      {FIX_STATUS[fix.status].label}
                    </span>
                  )}
                </span>
                <span className="truncate text-[15px] font-semibold text-gl-fg">{fix.title}</span>
                <span suppressHydrationWarning className="truncate text-xs text-gl-muted">
                  {[fix.venue, canWork ? fix.requesterName : null, ago(fix.createdAt)].filter(Boolean).join('  ·  ')}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
            </Surface>
          </button>
        ))}
      </div>
      <Sheet open={open != null} onClose={() => setOpenId(null)} labelledBy="fix-title" header={<span />}>
        {open && <FixDetail key={`${open.id}-${open.updatedAt}`} fix={open} canWork={canWork} onDone={() => setOpenId(null)} />}
      </Sheet>
    </>
  )
}
