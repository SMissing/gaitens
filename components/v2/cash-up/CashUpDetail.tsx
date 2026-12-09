'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DENOMINATIONS, VENUE_LABEL, countedPence, differencePence, formatPence, longDay, parseCount, type Counts, type Venue } from '@/lib/v2/cash-up'
import type { CashUpWithLines } from '@/lib/v2/cash-up-data'
import { TextInput } from '@/components/v2/ui/form'
import { MoneyField, Signed } from './parts'

function Row({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-3 py-1 text-[15px]', strong ? 'font-semibold text-gl-fg' : 'text-gl-muted')}>
      <span className="min-w-0 truncate">{label}</span>
      <span className="shrink-0 tabular-nums text-gl-fg">{value}</span>
    </div>
  )
}

const kicker = 'pt-3 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-muted'

/** One cash up in full, and (for managers) a way to correct it */
export function CashUpDetail({ cashUp, onDone }: { cashUp: CashUpWithLines; onDone: () => void }) {
  const [editing, setEditing] = useState(false)
  const receipts = cashUp.lines.filter(l => l.kind === 'receipt')
  const payouts = cashUp.lines.filter(l => l.kind === 'payout')
  const counts = DENOMINATIONS.filter(d => (cashUp.denominations[d.key] ?? 0) > 0)

  if (editing) return <CorrectForm cashUp={cashUp} onCancel={() => setEditing(false)} onSaved={onDone} />

  return (
    <div className="flex flex-col px-1 pb-2">
      <h2 id="cash-up-detail-title" className="text-xl font-bold tracking-[-0.02em] text-gl-fg">
        {VENUE_LABEL[cashUp.venue as Venue]} · {cashUp.tillName}
      </h2>
      <p className="text-[15px] text-gl-muted">
        {longDay(cashUp.tradingDate)} · counted by {cashUp.createdByName}
        {cashUp.updatedAt ? ' · corrected since' : ''}
      </p>
      <p className="mt-3 font-display text-[36px] font-black leading-10">
        <Signed pence={cashUp.differencePence} />
      </p>

      <p className={kicker}>The sum</p>
      <Row label="Cash counted" value={formatPence(cashUp.countedPence)} />
      <Row label="+ Receipts" value={formatPence(cashUp.receiptsPence)} />
      <Row label="+ Other cash out" value={formatPence(cashUp.payoutsPence)} />
      <Row label="− Float" value={formatPence(cashUp.floatPence)} />
      <Row label="− Till says cash" value={formatPence(cashUp.tillCashPence)} />
      <Row label="Card" value={formatPence(cashUp.tillCardPence)} />

      <p className={kicker}>Coins & notes</p>
      {counts.length === 0 ? <p className="py-1 text-[15px] text-gl-muted">None counted.</p> : counts.map(d => <Row key={d.key} label={`${cashUp.denominations[d.key]} × ${d.label}`} value={formatPence((cashUp.denominations[d.key] ?? 0) * d.pence)} />)}

      <p className={kicker}>Receipts</p>
      {receipts.length === 0 ? <p className="py-1 text-[15px] text-gl-muted">None.</p> : receipts.map(l => <Row key={l.id} label={l.note || 'Receipt'} value={formatPence(l.amountPence)} />)}

      <p className={kicker}>Other cash out</p>
      {payouts.length === 0 ? <p className="py-1 text-[15px] text-gl-muted">None.</p> : payouts.map(l => <Row key={l.id} label={l.note ?? ''} value={formatPence(l.amountPence)} />)}

      <button type="button" onClick={() => setEditing(true)} className="mt-5 rounded-[14px] bg-gl-raised px-4 py-[14px] text-base font-semibold text-gl-fg">
        Correct this cash up
      </button>
    </div>
  )
}

interface EditLine {
  amountPence: number | null
  note: string
}

function LinesEditor({ title, lines, onChange, noteRequired }: { title: string; lines: EditLine[]; onChange: (l: EditLine[]) => void; noteRequired: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <p className={kicker}>{title}</p>
      {lines.map((l, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="w-[130px] shrink-0">
            <MoneyField label="Amount" size="md" value={l.amountPence} onChange={p => onChange(lines.map((x, j) => (j === i ? { ...x, amountPence: p } : x)))} />
          </div>
          <TextInput
            value={l.note}
            onChange={e => onChange(lines.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
            placeholder={noteRequired ? 'What for?' : 'Note (optional)'}
            maxLength={120}
            aria-label={`${title} ${i + 1} note`}
          />
          <button type="button" onClick={() => onChange(lines.filter((_, j) => j !== i))} aria-label={`Remove ${title} ${i + 1}`} className="mb-2 flex size-10 shrink-0 items-center justify-center rounded-[10px] text-gl-muted hover:text-gl-red">
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...lines, { amountPence: null, note: '' }])} className="flex items-center gap-1.5 self-start rounded-full border border-gl-hairline px-3.5 py-2 text-sm font-semibold text-gl-fg">
        <Plus className="size-4" /> Add
      </button>
    </div>
  )
}

function CorrectForm({ cashUp, onCancel, onSaved }: { cashUp: CashUpWithLines; onCancel: () => void; onSaved: () => void }) {
  const router = useRouter()
  // Counts as typed, so "1.5" shows as wrong instead of being read as 15
  const [countText, setCountText] = useState<Record<string, string>>(() =>
    Object.fromEntries(DENOMINATIONS.map(d => [d.key, String(cashUp.denominations[d.key] ?? 0)]))
  )
  const badCounts = DENOMINATIONS.filter(d => parseCount(countText[d.key] ?? '') == null)
  const counts: Counts = Object.fromEntries(DENOMINATIONS.map(d => [d.key, parseCount(countText[d.key] ?? '') ?? 0]))
  const [floatPence, setFloat] = useState<number | null>(cashUp.floatPence)
  const [tillCash, setTillCash] = useState<number | null>(cashUp.tillCashPence)
  const [tillCard, setTillCard] = useState<number | null>(cashUp.tillCardPence)
  const toEdit = (kind: 'receipt' | 'payout') => cashUp.lines.filter(l => l.kind === kind).map(l => ({ amountPence: l.amountPence, note: l.note ?? '' }))
  const [receipts, setReceipts] = useState<EditLine[]>(toEdit('receipt'))
  const [payouts, setPayouts] = useState<EditLine[]>(toEdit('payout'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const linesOk = [...receipts, ...payouts].every(l => l.amountPence != null) && payouts.every(l => l.note.trim())
  const diff =
    floatPence != null && tillCash != null && linesOk
      ? differencePence({ floatPence, counts, receipts: receipts.map(l => l.amountPence!), payouts: payouts.map(l => l.amountPence!), tillCashPence: tillCash })
      : null

  async function save() {
    if (floatPence == null || tillCash == null || tillCard == null) return setError('Fill in the float and both till totals.')
    if (badCounts.length) return setError(`Whole numbers only for ${badCounts.map(d => d.label).join(', ')}.`)
    if (!linesOk) return setError('Every line needs an amount, and every cash out needs a reason.')
    setBusy(true)
    setError(null)
    const res = await fetch(`/api/cash-up/${cashUp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        floatPence,
        counts,
        receipts: receipts.map(l => ({ amountPence: l.amountPence, note: l.note.trim() || null })),
        payouts: payouts.map(l => ({ amountPence: l.amountPence, note: l.note.trim() })),
        tillCashPence: tillCash,
        tillCardPence: tillCard,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.refresh()
    onSaved()
  }

  return (
    <div className="flex flex-col gap-3 px-1 pb-2">
      <h2 id="cash-up-detail-title" className="text-xl font-bold tracking-[-0.02em] text-gl-fg">
        Correct {cashUp.tillName}, {longDay(cashUp.tradingDate)}
      </h2>
      <p className="text-sm text-gl-muted">Your name and the time are recorded against the change.</p>

      <div className="grid grid-cols-2 gap-3">
        <MoneyField label="Float" size="md" value={floatPence} onChange={setFloat} />
        <MoneyField label="Till says cash" size="md" value={tillCash} onChange={setTillCash} />
        <MoneyField label="Till says card" size="md" value={tillCard} onChange={setTillCard} />
      </div>

      <p className={kicker}>Coins & notes · {formatPence(countedPence(counts))}</p>
      <div className="grid grid-cols-3 gap-2">
        {DENOMINATIONS.map(d => (
          <label key={d.key} className="flex flex-col gap-1 rounded-[12px] border border-gl-hairline bg-gl-surface px-2.5 py-2">
            <span className="text-xs font-semibold text-gl-muted">{d.label}</span>
            <input
              inputMode="numeric"
              value={countText[d.key] ?? ''}
              aria-invalid={parseCount(countText[d.key] ?? '') == null}
              onChange={e => setCountText(c => ({ ...c, [d.key]: e.target.value }))}
              className={cn(
                'w-full bg-transparent text-lg font-semibold tabular-nums focus:outline-none',
                parseCount(countText[d.key] ?? '') == null ? 'text-gl-red' : 'text-gl-fg'
              )}
            />
          </label>
        ))}
      </div>

      <LinesEditor title="Receipts" lines={receipts} onChange={setReceipts} noteRequired={false} />
      <LinesEditor title="Other cash out" lines={payouts} onChange={setPayouts} noteRequired />

      <p className="pt-2 text-[15px] text-gl-muted">
        New result: {diff == null ? '—' : <Signed pence={diff} className="font-semibold" />}
      </p>
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <div className="flex gap-2.5">
        <button type="button" onClick={onCancel} className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-base font-semibold text-gl-fg">
          Cancel
        </button>
        <button type="button" onClick={save} disabled={busy} className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
          {busy ? 'Saving…' : 'Save correction'}
        </button>
      </div>
    </div>
  )
}
