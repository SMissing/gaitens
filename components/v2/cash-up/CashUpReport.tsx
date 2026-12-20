'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers */
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ChevronRight, Download, Pencil, Plus, Settings2, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CASH_UP_VENUES,
  QUICK_RANGES,
  VENUE_LABEL,
  VERDICT_LABEL,
  formatPence,
  longDay,
  stockLineValue,
  venueDayProgress,
  verdictFor,
  type QuickRange,
  type Venue,
} from '@/lib/v2/cash-up'
import type { CashUpReport as Report, CashUpWithLines, TakingsWithName } from '@/lib/v2/cash-up-data'
import { Sheet } from '@/components/v2/ui/Sheet'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { TextInput } from '@/components/v2/ui/form'
import { Column, Columns } from '@/components/v2/ui/Columns'
import { CashUpDetail } from './CashUpDetail'
import { MoneyField, Signed } from './parts'

const VERDICT_STYLE = {
  ok: 'border-gl-green/50 bg-gl-green/[0.12] text-gl-green',
  off: 'border-gl-amber/50 bg-gl-amber/[0.12] text-gl-amber',
  problem: 'border-gl-red/50 bg-gl-red/[0.12] text-gl-red',
} as const

const chip = (on: boolean) =>
  cn('shrink-0 rounded-full border px-3.5 py-2 text-sm font-semibold', on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')

const dayLabel = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' })

function Filters({ report, range }: { report: Report; range: QuickRange | 'custom' }) {
  const router = useRouter()
  const href = (p: { venue?: string; range?: string; from?: string; to?: string }) => {
    const q = new URLSearchParams({ venue: p.venue ?? report.venue, range: p.range ?? range })
    if ((p.range ?? range) === 'custom') {
      q.set('from', p.from ?? report.from)
      q.set('to', p.to ?? report.to)
    }
    return `/manage/cash-up?${q}`
  }
  return (
    <div className="flex flex-col gap-2.5">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
        {(['all', ...CASH_UP_VENUES] as const).map(v => (
          <Link key={v} href={href({ venue: v })} className={chip(report.venue === v)} scroll={false}>
            {v === 'all' ? 'All venues' : VENUE_LABEL[v]}
          </Link>
        ))}
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
        {QUICK_RANGES.map(r => (
          <Link key={r.key} href={href({ range: r.key })} className={chip(range === r.key)} scroll={false}>
            {r.label}
          </Link>
        ))}
        <Link href={href({ range: 'custom' })} className={chip(range === 'custom')} scroll={false}>
          Custom
        </Link>
      </div>
      {range === 'custom' && (
        <div className="grid grid-cols-2 gap-2">
          {(['from', 'to'] as const).map(k => (
            <label key={k} className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-gl-muted">{k === 'from' ? 'From' : 'To'}</span>
              <TextInput type="date" value={report[k]} onChange={e => e.target.value && router.push(href({ [k]: e.target.value }), { scroll: false })} />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

function Summary({ report }: { report: Report }) {
  const t = report.totals
  return (
    <Surface className="flex flex-col gap-4 rounded-[22px] p-[18px]">
      <div className={cn('flex flex-col items-center gap-1 rounded-[18px] border px-4 py-5 text-center', VERDICT_STYLE[t.verdict])}>
        <span className="font-display text-[40px] font-black uppercase leading-[42px]">{VERDICT_LABEL[t.verdict]}</span>
        <span className="text-sm text-gl-muted">
          {report.cashUps.length} till{report.cashUps.length === 1 ? '' : 's'} counted
          {report.stock.lines.length ? ` and ${report.stock.lines.length} stock line${report.stock.lines.length === 1 ? '' : 's'}` : ''}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['Cash', t.cashDifferencePence],
          ['Stock', t.stockDifferencePence],
          ['Overall', t.overallPence],
        ].map(([label, v]) => (
          <div key={label as string} className="flex flex-col gap-0.5 rounded-[14px] bg-gl-ink/50 px-2 py-3">
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-gl-subtle">{label as string}</span>
            <Signed pence={v as number} className="font-display text-[22px] font-black tabular-nums" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        {[
          ['Cash from tills', t.tillsCashPence],
          ['Cash taken', t.cashTakenPence],
          ['Card taken', t.cardTakenPence],
          ['Floats', t.floatPence],
          ['Receipts', t.receiptsPence],
          ['Other cash out', t.payoutsPence],
        ].map(([label, v]) => (
          <div key={label as string} className="flex justify-between gap-2">
            <span className="text-gl-muted">{label as string}</span>
            <span className="tabular-nums text-gl-fg">{formatPence(v as number)}</span>
          </div>
        ))}
      </div>
      {t.missingTakings > 0 && (
        <p className="flex items-start gap-2 rounded-[14px] border border-gl-amber/50 bg-gl-amber/[0.1] px-3 py-2.5 text-sm text-gl-amber">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          {t.missingTakings} venue day{t.missingTakings === 1 ? ' has' : 's have'} no cash taken yet, so {t.missingTakings === 1 ? 'it’s' : 'they’re'} left out of the cash figure.
        </p>
      )}
    </Surface>
  )
}

type TakingsTarget = { venue: Venue; tradingDate: string; takings: TakingsWithName | null }

/** Cash ups by day and venue: each venue's day against its Cash taken, with its tills under it */
function DayList({ report, onOpen, onTakings }: { report: Report; onOpen: (c: CashUpWithLines) => void; onTakings: (t: TakingsTarget) => void }) {
  if (report.days.length === 0) return <Surface className="px-4 py-5 text-[15px] text-gl-muted">No cash ups in this period.</Surface>
  return (
    <div className="flex flex-col gap-3">
      {report.days.map(d => {
        const progress = venueDayProgress(d, report.activeTills[d.venue] ?? [])
        return (
          <Surface key={`${d.tradingDate}|${d.venue}`}>
            <div className="flex items-start gap-3 border-b border-gl-hairline px-3.5 py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-semibold text-gl-fg">
                  {dayLabel(d.tradingDate)} · {VENUE_LABEL[d.venue]}
                </span>
                <span className="text-[13px] text-gl-muted">
                  {d.takings ? `Cash taken ${formatPence(d.takings.cashPence)} · card ${formatPence(d.takings.cardPence)}` : 'Cash and card taken not in yet'}
                  {progress.tillsIn < progress.tillsTotal ? ` · ${progress.tillsIn} of ${progress.tillsTotal} tills` : ''}
                </span>
              </span>
              {d.differencePence != null ? (
                <Signed pence={d.differencePence} className="shrink-0 pt-0.5 font-semibold tabular-nums" />
              ) : (
                <span className="shrink-0 pt-0.5 text-sm font-semibold text-gl-amber">No cash taken</span>
              )}
              <button
                type="button"
                onClick={() => onTakings({ venue: d.venue, tradingDate: d.tradingDate, takings: d.takings })}
                aria-label={`${d.takings ? 'Correct' : 'Put in'} cash and card taken, ${VENUE_LABEL[d.venue]} ${dayLabel(d.tradingDate)}`}
                className="-mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-gl-muted hover:bg-white/[0.06] hover:text-gl-fg"
              >
                {d.takings ? <Pencil className="size-4" /> : <Plus className="size-4" />}
              </button>
            </div>
            {d.tills.length > 0 && (
              <ul className="divide-y divide-gl-hairline">
                {d.tills.map(c => (
                  <li key={c.id}>
                    <button type="button" onClick={() => onOpen(c)} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-white/[0.03]">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[15px] text-gl-fg">{c.tillName}</span>
                        <span className="truncate text-[13px] text-gl-muted">
                          {c.createdByName}
                          {c.updatedAt ? ' · corrected' : ''}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums text-gl-fg">{formatPence(c.differencePence)}</span>
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Surface>
        )
      })}
    </div>
  )
}

/** A manager putting in or correcting a venue's Cash and Card taken for a day */
function TakingsEditor({ target, onDone }: { target: TakingsTarget; onDone: () => void }) {
  const router = useRouter()
  const [cash, setCash] = useState<number | null>(target.takings?.cashPence ?? null)
  const [card, setCard] = useState<number | null>(target.takings?.cardPence ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (cash == null || card == null) return setError('Fill in both.')
    setBusy(true)
    setError(null)
    const res = await fetch('/api/cash-up/takings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ venue: target.venue, tradingDate: target.tradingDate, cashPence: cash, cardPence: card }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.refresh()
    onDone()
  }

  return (
    <div className="flex flex-col gap-3 px-1 pb-2">
      <h2 id="cash-up-takings-title" className="text-xl font-bold tracking-[-0.02em] text-gl-fg">
        {VENUE_LABEL[target.venue]} took
      </h2>
      <p className="text-[15px] text-gl-muted">
        {longDay(target.tradingDate)}
        {target.takings ? ` · put in by ${target.takings.createdByName}${target.takings.updatedAt ? ', corrected since' : ''}` : ''}
      </p>
      <MoneyField label="Cash taken" size="md" value={cash} onChange={setCash} />
      <MoneyField label="Card taken" size="md" value={card} onChange={setCard} />
      {target.takings && <p className="text-sm text-gl-muted">The old figures are kept on record, with your name against the change.</p>}
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
        {busy ? 'Saving…' : 'Save'}
      </button>
    </div>
  )
}

interface DraftLine {
  item: string
  qty: string
  price: number | null
  note: string
}

const toDraft = (r: Report): DraftLine[] =>
  r.stock.lines.map(l => ({ item: l.item, qty: String(l.quantity), price: l.unitPricePence, note: l.note ?? '' }))

const parseQty = (q: string) => {
  const n = Number(q.trim().replace(',', '.').replace('−', '-'))
  return q.trim() !== '' && Number.isFinite(n) && n !== 0 ? n : null
}

function StockLines({ report }: { report: Report }) {
  const router = useRouter()
  const [lines, setLines] = useState<DraftLine[]>(() => toDraft(report))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const set = (i: number, changes: Partial<DraftLine>) => {
    setSaved(false)
    setLines(ls => ls.map((l, j) => (j === i ? { ...l, ...changes } : l)))
  }
  const total = lines.reduce((s, l) => {
    const q = parseQty(l.qty)
    return q == null || l.price == null ? s : s + stockLineValue({ quantity: q, unitPricePence: l.price })
  }, 0)
  const dirty = JSON.stringify(lines) !== JSON.stringify(toDraft(report))
  const liveOverall = report.totals.cashDifferencePence + total

  async function save() {
    const bad = lines.findIndex(l => !l.item.trim() || parseQty(l.qty) == null || l.price == null)
    if (bad >= 0) return setError(`Line ${bad + 1} needs an item, a quantity up (+) or down (−), and a price.`)
    setBusy(true)
    setError(null)
    const res = await fetch('/api/cash-up/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: report.venue,
        from: report.from,
        to: report.to,
        lines: lines.map(l => ({ item: l.item.trim(), quantity: parseQty(l.qty), unitPricePence: l.price, note: l.note.trim() || null })),
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    setSaved(true)
    router.refresh()
  }

  return (
    <section>
      <SectionLabel className="text-gl-amber" aside={lines.length ? <Signed pence={total} /> : undefined}>
        Stock up / down
      </SectionLabel>
      <Surface className="flex flex-col gap-3 p-3.5">
        <p className="text-sm text-gl-muted">
          What stock are we up or down for this period, roughly? Use + for up and − for down, e.g. −3 bottles of Peroni at £1.80.
        </p>
        {lines.map((l, i) => {
          const q = parseQty(l.qty)
          return (
            <div key={i} className="flex flex-col gap-2 rounded-[14px] border border-gl-hairline bg-gl-ink/40 p-2.5">
              <div className="flex gap-2">
                <TextInput value={l.item} onChange={e => set(i, { item: e.target.value })} placeholder="Item, e.g. Peroni bottles" maxLength={80} aria-label={`Stock line ${i + 1} item`} className="py-2.5" />
                <button type="button" onClick={() => setLines(ls => ls.filter((_, j) => j !== i))} aria-label={`Remove stock line ${i + 1}`} className="flex size-11 shrink-0 items-center justify-center rounded-[10px] text-gl-muted hover:text-gl-red">
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="flex items-end gap-2">
                <label className="flex w-[92px] shrink-0 flex-col gap-1">
                  <span className="text-xs font-semibold text-gl-muted">Qty ±</span>
                  <TextInput value={l.qty} onChange={e => set(i, { qty: e.target.value })} inputMode="text" placeholder="-3" aria-invalid={l.qty !== '' && q == null} className="py-2.5" />
                </label>
                <div className="min-w-0 flex-1">
                  <MoneyField label="Price each" size="md" value={l.price} onChange={p => set(i, { price: p })} />
                </div>
                <span className="w-[76px] shrink-0 pb-3 text-right text-[15px] font-semibold tabular-nums">
                  {q != null && l.price != null ? <Signed pence={stockLineValue({ quantity: q, unitPricePence: l.price })} /> : '—'}
                </span>
              </div>
              <TextInput value={l.note} onChange={e => set(i, { note: e.target.value })} placeholder="Note (optional)" maxLength={120} className="py-2" />
            </div>
          )
        })}
        <button
          type="button"
          onClick={() => {
            setSaved(false)
            setLines(ls => [...ls, { item: '', qty: '', price: null, note: '' }])
          }}
          className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-white/20 px-4 py-3 text-[15px] font-semibold text-gl-fg"
        >
          <Plus className="size-4" /> Add a stock line
        </button>
        {dirty && (
          <p className="text-sm text-gl-muted">
            With these: overall <Signed pence={liveOverall} className="font-semibold" />, {VERDICT_LABEL[verdictFor(liveOverall, report.limits)].toLowerCase()}.
          </p>
        )}
        {error && <p className="text-[13px] text-gl-red">{error}</p>}
        {(dirty || saved) && (
          <button
            type="button"
            onClick={save}
            disabled={busy || !dirty}
            className="rounded-[14px] bg-gl-yellow px-4 py-[14px] text-base font-semibold text-gl-ink disabled:opacity-60"
          >
            {busy ? 'Saving…' : saved && !dirty ? 'Saved' : 'Save stock lines'}
          </button>
        )}
      </Surface>
    </section>
  )
}

function Limits({ limits }: { limits: Report['limits'] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [ok, setOk] = useState<number | null>(limits.okPence)
  const [off, setOff] = useState<number | null>(limits.offPence)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (ok == null || off == null) return setError('Fill in both limits.')
    const res = await fetch('/api/cash-up/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ okPence: ok, offPence: off }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save.')
    setError(null)
    setOpen(false)
    router.refresh()
  }

  return (
    <section>
      <button type="button" onClick={() => setOpen(o => !o)} className="flex w-full items-center gap-2 py-1 text-sm font-semibold text-gl-muted hover:text-gl-fg">
        <Settings2 className="size-4" /> Verdict limits: makes sense within {formatPence(limits.okPence)}, a bit off within {formatPence(limits.offPence)}
      </button>
      {open && (
        <Surface className="mt-2 flex flex-col gap-3 p-3.5">
          <MoneyField label="Makes sense if within (either way)" size="md" value={ok} onChange={setOk} />
          <MoneyField label="A bit off if within (beyond is a problem)" size="md" value={off} onChange={setOff} />
          {error && <p className="text-[13px] text-gl-red">{error}</p>}
          <button type="button" onClick={save} className="rounded-[14px] bg-gl-yellow px-4 py-[14px] text-base font-semibold text-gl-ink">
            Save limits
          </button>
        </Surface>
      )}
    </section>
  )
}

/** Manage › Cash-up reports: pick a venue and period, see what we're up or down, add stock, get the PDF */
export function CashUpReport({ report, range, isAdmin }: { report: Report; range: QuickRange | 'custom'; isAdmin: boolean }) {
  const [open, setOpen] = useState<CashUpWithLines | null>(null)
  const [takings, setTakings] = useState<TakingsTarget | null>(null)
  const pdfHref = `/api/cash-up/report?${new URLSearchParams({ venue: report.venue, from: report.from, to: report.to, format: 'pdf' })}`
  const period = report.from === report.to ? dayLabel(report.from) : `${dayLabel(report.from)} – ${dayLabel(report.to)}`

  return (
    <>
      <Columns>
        <Column>
          <Filters report={report} range={range} />
          <p className="text-sm text-gl-muted">
            {report.venue === 'all' ? 'All venues' : VENUE_LABEL[report.venue]} · {period}
          </p>
          <Summary report={report} />
          <a
            href={pdfHref}
            className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95"
          >
            <Download className="size-5" /> Download PDF report
          </a>
          <StockLines key={`${report.venue}|${report.from}|${report.to}|${report.stock.updatedAt}`} report={report} />
          {isAdmin && <Limits key={`${report.limits.okPence}-${report.limits.offPence}`} limits={report.limits} />}
        </Column>
        <Column>
          <section>
            <SectionLabel className="text-gl-green" aside="Tills" asideHref="/manage/cash-up/tills">
              Cash ups
            </SectionLabel>
            <DayList report={report} onOpen={setOpen} onTakings={setTakings} />
          </section>
        </Column>
      </Columns>
      <Sheet open={open != null} onClose={() => setOpen(null)} labelledBy="cash-up-detail-title" header={<span />}>
        {open && <CashUpDetail key={open.id} cashUp={open} onDone={() => setOpen(null)} />}
      </Sheet>
      <Sheet open={takings != null} onClose={() => setTakings(null)} labelledBy="cash-up-takings-title" header={<span />}>
        {takings && <TakingsEditor key={`${takings.venue}|${takings.tradingDate}`} target={takings} onDone={() => setTakings(null)} />}
      </Sheet>
    </>
  )
}

