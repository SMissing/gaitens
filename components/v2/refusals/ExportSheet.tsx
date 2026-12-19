'use client'

import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { Sheet } from '@/components/v2/ui/Sheet'
import { ChoiceGroup, type ChoiceOption } from '@/components/v2/ui/Choice'
import { Field, TextInput } from '@/components/v2/ui/form'
import { REFUSAL_VENUES, type RefusalVenue } from '@/lib/v2/refusals'

type Venue = RefusalVenue | 'All'
type Period = 'week' | 'month' | '3-months' | 'year' | 'all' | 'custom'

const VENUES: ChoiceOption<Venue>[] = [{ value: 'All', label: 'All' }, ...REFUSAL_VENUES.map(v => ({ value: v, label: v }))]
const PERIODS: ChoiceOption<Period>[] = [
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: '3-months', label: '3 months' },
  { value: 'year', label: 'This year' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Pick dates' },
]

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function range(period: Period, today: Date): { from: string | null; to: string | null } {
  const y = today.getFullYear()
  const m = today.getMonth()
  switch (period) {
    case 'week':
      return { from: key(new Date(y, m, today.getDate() - ((today.getDay() + 6) % 7))), to: key(today) }
    case 'month':
      return { from: key(new Date(y, m, 1)), to: key(today) }
    case '3-months':
      return { from: key(new Date(y, m - 3, today.getDate() + 1)), to: key(today) }
    case 'year':
      return { from: key(new Date(y, 0, 1)), to: key(today) }
    default:
      return { from: null, to: null }
  }
}

/**
 * Manage · Refusals · Export (Figma: Refusals review 139:734): pick a venue and a period,
 * download the refusals log as a PDF for a licensing visit (/api/refusals/export).
 */
export function ExportSheet({ initialVenue }: { initialVenue: Venue }) {
  const [open, setOpen] = useState(false)
  const [venue, setVenue] = useState<Venue>(initialVenue)
  const [period, setPeriod] = useState<Period>('month')
  const today = key(new Date())
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)

  const r = period === 'custom' ? { from, to } : range(period, new Date())
  const invalid = period === 'custom' && (!from || !to || from > to)
  const qs = new URLSearchParams({ venue })
  if (r.from) qs.set('from', r.from)
  if (r.to) qs.set('to', r.to)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="squircle flex items-center gap-1.5 rounded-[12px] bg-[#242424] px-3.5 py-2 text-sm font-semibold text-gl-fg transition-colors hover:bg-gl-raised"
      >
        <Upload className="size-4" />
        Export
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Export refusals" className="gap-5">
        <p className="-mt-2 text-sm text-gl-muted">A PDF of every refusal, for a licensing visit.</p>
        <section className="flex flex-col gap-2.5">
          <p className="text-sm font-semibold text-gl-fg">Venue</p>
          <ChoiceGroup label="Venue" options={VENUES} value={venue} onChange={setVenue} />
        </section>
        <section className="flex flex-col gap-2.5">
          <p className="text-sm font-semibold text-gl-fg">Period</p>
          <ChoiceGroup label="Period" options={PERIODS} value={period} onChange={setPeriod} />
        </section>
        {period === 'custom' && (
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="From">
              <TextInput type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} />
            </Field>
            <Field label="To">
              <TextInput type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} />
            </Field>
          </div>
        )}
        <a
          href={invalid ? undefined : `/api/refusals/export?${qs}`}
          aria-disabled={invalid}
          download
          onClick={e => {
            if (invalid) e.preventDefault()
          }}
          className="squircle flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 aria-disabled:opacity-50"
        >
          <Download className="size-[18px]" />
          Download PDF
        </a>
      </Sheet>
    </>
  )
}
