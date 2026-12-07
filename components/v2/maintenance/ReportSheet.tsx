'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers */
import { useState, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Download, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { JOB_VENUES, isStockJob, type JobVenue } from '@/lib/v2/maintenance-jobs'
import type { MaintenanceReport } from '@/lib/v2/maintenance-report'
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

const dayLabel = (k: string) =>
  new Date(`${k}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' })

/** Filename from Content-Disposition, falling back to a plain one */
function filenameOf(res: Response) {
  const cd = res.headers.get('Content-Disposition') ?? ''
  const star = /filename\*=UTF-8''([^;]+)/i.exec(cd)?.[1]
  if (star) return decodeURIComponent(star)
  return /filename="([^"]+)"/i.exec(cd)?.[1] ?? 'Maintenance log.pdf'
}

/**
 * Manage · Maintenance log · Report: pick a venue and a period, review every job (untick any that
 * shouldn't be in it, like stock runs), then download a dated PDF log (/api/maintenance/report).
 */
export function ReportSheet() {
  const [open, setOpen] = useState(false)
  const [venue, setVenue] = useState<Venue>('All')
  const [period, setPeriod] = useState<Period>('all')
  const today = key(new Date())
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [report, setReport] = useState<MaintenanceReport | null>(null)
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<'load' | 'pdf' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const r = period === 'custom' ? { from, to } : range(period, new Date())
  const invalid = period === 'custom' && (!from || !to || from > to)
  const filter = { venue, from: r.from, to: r.to }

  const allJobs = report?.days.flatMap(d => d.jobs) ?? []
  const stockKeys = allJobs.filter(j => isStockJob(j.text)).map(j => j.key)
  const stockTicked = stockKeys.some(k => !excluded.has(k))
  const tickedCount = allJobs.length - allJobs.filter(j => excluded.has(j.key)).length
  const periodLabel = PERIODS.find(p => p.key === period)?.label ?? ''

  function close() {
    setOpen(false)
    setReport(null)
    setError(null)
  }

  const toggle = (keys: string[], out: boolean) =>
    setExcluded(prev => {
      const next = new Set(prev)
      for (const k of keys) {
        if (out) next.add(k)
        else next.delete(k)
      }
      return next
    })

  async function review() {
    setBusy('load')
    setError(null)
    const qs = new URLSearchParams({ venue, format: 'json' })
    if (r.from) qs.set('from', r.from)
    if (r.to) qs.set('to', r.to)
    const res = await fetch(`/api/maintenance/report?${qs}`).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok || !data) return setError(data?.error ?? 'Couldn’t load the jobs. Try again.')
    setExcluded(new Set())
    setReport(data as MaintenanceReport)
  }

  async function download() {
    setBusy('pdf')
    setError(null)
    const res = await fetch('/api/maintenance/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...filter, exclude: Array.from(excluded) }),
    }).catch(() => null)
    if (!res?.ok) {
      setBusy(null)
      const data = await res?.json().catch(() => null)
      return setError(data?.error ?? 'Couldn’t make the PDF. Try again.')
    }
    const url = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = filenameOf(res)
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setBusy(null)
  }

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

      <Sheet open={open} onClose={close} title={report ? 'Review jobs' : 'Maintenance report'}>
        {report ? (
          <div className="flex flex-col gap-4 px-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReport(null)}
                className="flex items-center gap-1 rounded-full border border-gl-hairline bg-gl-surface py-1.5 pl-2 pr-3 text-sm font-semibold text-gl-fg"
              >
                <ChevronLeft className="size-4" />
                Back
              </button>
              <span className="min-w-0 flex-1 truncate text-right text-[13px] text-gl-muted">
                {venue === 'All' ? 'All venues' : venue}  ·  {periodLabel}
              </span>
            </div>

            {allJobs.length === 0 ? (
              <Surface className="px-4 py-5 text-[15px] text-gl-muted">No maintenance logged for this venue in this time frame.</Surface>
            ) : (
              <>
                <p className="text-sm text-gl-muted">Untick anything you don’t want in the PDF.</p>
                <div className="flex flex-wrap gap-2">
                  {stockKeys.length > 0 && (
                    <Chip on={!stockTicked} onClick={() => toggle(stockKeys, stockTicked)}>
                      {stockTicked ? `Untick stock runs (${stockKeys.length})` : `Stock runs left out (${stockKeys.length})`}
                    </Chip>
                  )}
                  <Chip on={false} onClick={() => toggle(allJobs.map(j => j.key), tickedCount > 0)}>
                    {tickedCount > 0 ? 'Untick all' : 'Tick all'}
                  </Chip>
                </div>

                <div className="flex flex-col gap-3">
                  {report.days.map(d => (
                    <div key={d.shiftId}>
                      <div className="flex items-baseline justify-between px-1 pb-1.5">
                        <span className="text-[13px] font-semibold text-gl-fg">{dayLabel(d.date)}</span>
                        <span className="text-xs text-gl-subtle">{d.by}</span>
                      </div>
                      <div className="overflow-hidden rounded-[18px] border border-gl-hairline bg-gl-surface">
                        {d.jobs.map(j => {
                          const on = !excluded.has(j.key)
                          return (
                            <button
                              key={j.key}
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              onClick={() => toggle([j.key], on)}
                              className="flex w-full items-start gap-3 border-b border-gl-hairline px-3.5 py-2.5 text-left last:border-0"
                            >
                              <span
                                className={cn(
                                  'mt-px flex size-6 shrink-0 items-center justify-center rounded-full border-2',
                                  on ? 'border-gl-green bg-gl-green text-gl-ink' : 'border-gl-subtle'
                                )}
                              >
                                {on && <Check className="size-3.5" strokeWidth={3} />}
                              </span>
                              <span className="flex min-w-0 flex-col">
                                <span className={cn('text-[15px] leading-snug', on ? 'text-gl-fg' : 'text-gl-subtle line-through')}>{j.text}</span>
                                {venue === 'All' && j.venues.length > 0 && <span className="text-xs text-gl-subtle">{j.venues.join(' / ')}</span>}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {error && <p className="text-[13px] text-gl-red">{error}</p>}

            <div className="sticky bottom-0 -mx-5 bg-gradient-to-t from-gl-sheet via-gl-sheet to-transparent px-5 pb-1 pt-4">
              <button
                type="button"
                onClick={download}
                disabled={busy != null || tickedCount === 0}
                className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60"
              >
                <Download className="size-4" />
                {busy === 'pdf' ? 'Making the PDF…' : `Download PDF (${tickedCount} ${tickedCount === 1 ? 'job' : 'jobs'})`}
              </button>
            </div>
          </div>
        ) : (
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

            {invalid && <p className="text-[13px] text-gl-red">The start date needs to be on or before the end date.</p>}
            {error && <p className="text-[13px] text-gl-red">{error}</p>}

            <button
              type="button"
              onClick={review}
              disabled={invalid || busy != null}
              className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60"
            >
              {busy === 'load' ? 'Loading jobs…' : 'Review'}
            </button>
          </div>
        )}
      </Sheet>
    </>
  )
}
