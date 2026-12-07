'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers */
import { useState, type ReactNode } from 'react'
import { ChevronRight, Download, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { JOB_VENUES, type JobVenue } from '@/lib/v2/maintenance-jobs'
import { VENUES } from '@/components/v2/calendar/EventArt'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'
import { Field, TextInput } from '@/components/v2/ui/form'

type Venue = JobVenue | 'All'
type Period = 'all' | 'this-month' | 'last-month' | 'last-3-months' | 'this-year' | 'custom'

const PERIODS: { key: Period; label: string }[] = [
  { key: 'all', label: 'All time' },
  { key: 'this-month', label: 'This month' },
  { key: 'last-month', label: 'Last month' },
  { key: 'last-3-months', label: 'Last 3 months' },
  { key: 'this-year', label: 'This year' },
  { key: 'custom', label: 'Pick dates' },
]

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** from/to date keys for a preset; null means open-ended */
function range(period: Period, today: Date): { from: string | null; to: string | null } {
  const y = today.getFullYear()
  const m = today.getMonth()
  switch (period) {
    case 'this-month':
      return { from: key(new Date(y, m, 1)), to: key(today) }
    case 'last-month':
      return { from: key(new Date(y, m - 1, 1)), to: key(new Date(y, m, 0)) }
    case 'last-3-months':
      return { from: key(new Date(y, m - 3, today.getDate() + 1)), to: key(today) }
    case 'this-year':
      return { from: key(new Date(y, 0, 1)), to: key(today) }
    default:
      return { from: null, to: null }
  }
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold',
        on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
      )}
    >
      {children}
    </button>
  )
}

/**
 * Manage · Maintenance log · Report: pick a venue and a period, download a dated PDF log of
 * every job done there (GET /api/maintenance/report).
 */
export function ReportSheet() {
  const [open, setOpen] = useState(false)
  const [venue, setVenue] = useState<Venue>('All')
  const [period, setPeriod] = useState<Period>('all')
  const today = key(new Date())
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)

  const r = period === 'custom' ? { from, to } : range(period, new Date())
  const invalid = period === 'custom' && (!from || !to || from > to)
  const qs = new URLSearchParams({ venue })
  if (r.from) qs.set('from', r.from)
  if (r.to) qs.set('to', r.to)
  const href = `/api/maintenance/report?${qs}`

  return (
    <>
      <Surface>
        <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-gl-fg">
            <FileText className="size-[18px]" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold text-gl-fg">Maintenance report</span>
            <span className="text-xs text-gl-muted">A dated PDF of the work done at a venue</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
        </button>
      </Surface>

      <Sheet open={open} onClose={() => setOpen(false)} title="Maintenance report">
        <div className="flex flex-col gap-5 px-1">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-gl-fg">Venue</span>
            <div className="flex flex-wrap gap-2">
              <Chip on={venue === 'All'} onClick={() => setVenue('All')}>
                All venues
              </Chip>
              {JOB_VENUES.map(v => {
                const src = VENUES.find(x => x.name === v)?.sticker
                return (
                  <Chip key={v} on={venue === v} onClick={() => setVenue(v)}>
                    {src && <img src={src} alt="" width={16} height={16} className="size-4 max-w-none" />}
                    {v}
                  </Chip>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-gl-fg">Time frame</span>
            <div className="flex flex-wrap gap-2">
              {PERIODS.map(p => (
                <Chip key={p.key} on={period === p.key} onClick={() => setPeriod(p.key)}>
                  {p.label}
                </Chip>
              ))}
            </div>
          </div>

          {period === 'custom' && (
            <div className="flex gap-2.5">
              <Field label="From" className="flex-1">
                <TextInput type="date" value={from} max={to || today} onChange={e => setFrom(e.target.value)} />
              </Field>
              <Field label="To" className="flex-1">
                <TextInput type="date" value={to} min={from} max={today} onChange={e => setTo(e.target.value)} />
              </Field>
            </div>
          )}

          {invalid ? (
            <p className="text-[13px] text-gl-red">The start date needs to be on or before the end date.</p>
          ) : null}

          <a
            href={invalid ? undefined : href}
            download
            aria-disabled={invalid}
            className={cn(
              'flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink',
              invalid && 'pointer-events-none opacity-60'
            )}
          >
            <Download className="size-4" />
            Download PDF
          </a>
        </div>
      </Sheet>
    </>
  )
}
