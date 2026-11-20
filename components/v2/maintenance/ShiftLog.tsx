'use client'

/* eslint-disable @next/next/no-img-element -- shift photos from Supabase storage */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, ChevronRight, MapPin } from 'lucide-react'
import { formatMs, shiftBreakMs, shiftWorkedMs } from '@/lib/maintenance-hours'
import type { MaintenanceShift } from '@/types/database'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Avatar, Surface } from '@/components/v2/ui/primitives'
import { Field, TextInput } from '@/components/v2/ui/form'

const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })

/** datetime-local value in the browser's own time zone */
function toLocalInput(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function EditShift({ shift, onDone }: { shift: MaintenanceShift; onDone: () => void }) {
  const router = useRouter()
  const [inAt, setInAt] = useState(toLocalInput(shift.clockInAt))
  const [outAt, setOutAt] = useState(toLocalInput(shift.clockOutAt ?? new Date().toISOString()))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    setError(null)
    const res = await fetch('/api/maintenance/shifts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shiftId: shift.id, clockInAt: new Date(inAt).toISOString(), clockOutAt: new Date(outAt).toISOString() }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save.')
    router.refresh()
    onDone()
  }

  return (
    <div className="flex flex-col gap-3.5 px-1">
      <h2 id="shift-title" className="text-xl font-bold text-gl-fg">
        {shift.user?.name ?? 'Shift'}
      </h2>
      {shift.notes && <p className="whitespace-pre-line text-[15px] text-gl-fg/90">{shift.notes}</p>}
      {shift.photos?.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {shift.photos.map(p => (
            <a key={p} href={p} target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-xl">
              <img src={p} alt="" className="size-full object-cover" />
            </a>
          ))}
        </div>
      )}
      <p className="flex items-center gap-1.5 text-xs text-gl-muted">
        <MapPin className="size-3.5" />
        {shift.clockInLat != null ? `Clocked in at ${shift.clockInLat.toFixed(4)}, ${shift.clockInLng?.toFixed(4)}` : 'No location recorded'}
      </p>
      <div className="flex gap-2.5">
        <Field label="Clock in" className="flex-1">
          <TextInput type="datetime-local" value={inAt} onChange={e => setInAt(e.target.value)} />
        </Field>
        <Field label={shift.status === 'open' ? 'Clock out (closes it)' : 'Clock out'} className="flex-1">
          <TextInput type="datetime-local" value={outAt} onChange={e => setOutAt(e.target.value)} />
        </Field>
      </div>
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
        {busy ? 'Saving…' : shift.status === 'open' ? 'Close shift' : 'Save times'}
      </button>
    </div>
  )
}

/** Manage · Maintenance log: everyone's clock-ins for a day; managers can correct times. */
export function ShiftLog({ shifts }: { shifts: MaintenanceShift[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = shifts.find(s => s.id === openId) ?? null

  if (shifts.length === 0) return <Surface className="px-4 py-5 text-[15px] text-gl-muted">No one clocked in this day.</Surface>

  return (
    <>
      <Surface>
        <ul className="divide-y divide-gl-hairline">
          {shifts.map(s => {
            const br = shiftBreakMs(s)
            return (
              <li key={s.id}>
                <button type="button" onClick={() => setOpenId(s.id)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]">
                  <Avatar name={s.user?.name ?? '?'} className="size-9 text-xs" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] font-semibold text-gl-fg">{s.user?.name ?? 'Unknown'}</span>
                    <span className="flex items-center gap-1.5 truncate text-xs text-gl-muted">
                      {[`${clock(s.clockInAt)} – ${s.clockOutAt ? clock(s.clockOutAt) : 'now'}`, formatMs(shiftWorkedMs(s)), br ? `${formatMs(br)} break` : null, s.editedAt ? 'edited' : null]
                        .filter(Boolean)
                        .join('  ·  ')}
                      {s.photos?.length ? (
                        <>
                          <Camera className="size-3.5" /> {s.photos.length}
                        </>
                      ) : null}
                    </span>
                  </span>
                  {s.status === 'open' && <span className="shrink-0 rounded-full bg-gl-green/[0.14] px-2.5 py-1 text-[11px] font-semibold text-gl-green">On shift</span>}
                  <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                </button>
              </li>
            )
          })}
        </ul>
      </Surface>
      <Sheet open={open != null} onClose={() => setOpenId(null)} labelledBy="shift-title" header={<span />}>
        {open && <EditShift key={open.id} shift={open} onDone={() => setOpenId(null)} />}
      </Sheet>
    </>
  )
}
