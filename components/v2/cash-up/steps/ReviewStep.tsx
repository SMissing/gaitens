'use client'

import type { ReactNode } from 'react'
import { Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DENOMINATIONS, VENUE_LABEL, countedPence, differencePence, formatPence, longDay, type Counts, type Venue } from '@/lib/v2/cash-up'
import type { MoneyLine } from './LinesStep'
import { StepTitle, resultWords } from '../parts'

function Block({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <section className="rounded-[18px] border border-gl-hairline bg-gl-surface p-3.5">
      <div className="flex items-center justify-between pb-2">
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-muted">{title}</h2>
        <button type="button" onClick={onEdit} className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold text-gl-fg hover:bg-white/[0.06]">
          <Pencil className="size-3.5" /> Edit
        </button>
      </div>
      {children}
    </section>
  )
}

function Line({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-3 py-1 text-[15px]', strong ? 'font-semibold text-gl-fg' : 'text-gl-muted')}>
      <span className="min-w-0 truncate">{label}</span>
      <span className="shrink-0 tabular-nums text-gl-fg">{value}</span>
    </div>
  )
}

export interface ReviewData {
  venue: Venue
  tillName: string
  tradingDate: string
  floatPence: number
  counts: Counts
  receipts: MoneyLine[]
  payouts: MoneyLine[]
  tillCashPence: number
  tillCardPence: number
  replacing: boolean
}

/** Everything on one screen before it's sent, with the result big and an Edit on every part */
export function ReviewStep({ data, goTo }: { data: ReviewData; goTo: (step: 'where' | 'when' | 'float' | 'coins' | 'receipts' | 'payouts' | 'till') => void }) {
  const counted = countedPence(data.counts)
  const receipts = data.receipts.reduce((s, l) => s + l.amountPence, 0)
  const payouts = data.payouts.reduce((s, l) => s + l.amountPence, 0)
  const diff = differencePence({
    floatPence: data.floatPence,
    counts: data.counts,
    receipts: data.receipts.map(l => l.amountPence),
    payouts: data.payouts.map(l => l.amountPence),
    tillCashPence: data.tillCashPence,
  })
  const shown = DENOMINATIONS.filter(d => (data.counts[d.key] ?? 0) > 0)

  return (
    <div className="flex flex-col gap-3">
      <StepTitle kicker="Check it over" title="How did we do?" />

      <div
        className={cn(
          'cu-pop flex flex-col items-center gap-1 rounded-[22px] border px-4 py-6 text-center',
          diff === 0 ? 'border-gl-green/50 bg-gl-green/[0.12]' : diff > 0 ? 'border-gl-green/40 bg-gl-green/[0.08]' : 'border-gl-red/50 bg-gl-red/[0.12]'
        )}
      >
        <span className={cn('font-display text-[48px] font-black uppercase leading-[50px]', diff < 0 ? 'text-gl-red' : 'text-gl-green')}>{resultWords(diff)}</span>
        <span className="text-[15px] text-gl-muted">
          {diff === 0 ? 'The till balances to the penny.' : diff > 0 ? 'More cash than the till expected.' : 'Less cash than the till expected.'}
        </span>
      </div>

      {data.replacing && (
        <p className="rounded-[14px] border border-gl-amber/50 bg-gl-amber/[0.12] px-3.5 py-2.5 text-sm text-gl-amber">
          This replaces the cash up already done for this till and day. The old one is kept on record.
        </p>
      )}

      <Block title="Till and day" onEdit={() => goTo('when')}>
        <Line label={`${VENUE_LABEL[data.venue]} · ${data.tillName}`} value="" strong />
        <Line label={longDay(data.tradingDate)} value="" strong />
      </Block>

      <Block title="The sum" onEdit={() => goTo('till')}>
        <Line label="Cash counted" value={formatPence(counted)} />
        <Line label="+ Receipts" value={formatPence(receipts)} />
        <Line label="+ Other cash out" value={formatPence(payouts)} />
        <Line label="− Float" value={formatPence(data.floatPence)} />
        <Line label="− Till says cash" value={formatPence(data.tillCashPence)} />
        <div className="mt-1 border-t border-gl-hairline pt-1">
          <Line label="Difference" value={<span className={diff < 0 ? 'text-gl-red' : diff > 0 ? 'text-gl-green' : ''}>{formatPence(diff, { signed: true })}</span>} strong />
        </div>
        <Line label="Card (for the record)" value={formatPence(data.tillCardPence)} />
      </Block>

      <Block title="Float" onEdit={() => goTo('float')}>
        <Line label="Float in the till" value={formatPence(data.floatPence)} strong />
      </Block>

      <Block title="Coins & notes" onEdit={() => goTo('coins')}>
        {shown.length === 0 ? (
          <p className="text-[15px] text-gl-muted">Nothing counted.</p>
        ) : (
          shown.map(d => <Line key={d.key} label={`${data.counts[d.key]} × ${d.label}`} value={formatPence((data.counts[d.key] ?? 0) * d.pence)} />)
        )}
        <div className="mt-1 border-t border-gl-hairline pt-1">
          <Line label="Total counted" value={formatPence(counted)} strong />
        </div>
      </Block>

      <Block title={`Receipts (${data.receipts.length})`} onEdit={() => goTo('receipts')}>
        {data.receipts.length === 0 ? <p className="text-[15px] text-gl-muted">None.</p> : data.receipts.map((l, i) => <Line key={i} label={l.note || 'Receipt'} value={formatPence(l.amountPence)} />)}
      </Block>

      <Block title={`Other cash out (${data.payouts.length})`} onEdit={() => goTo('payouts')}>
        {data.payouts.length === 0 ? <p className="text-[15px] text-gl-muted">None.</p> : data.payouts.map((l, i) => <Line key={i} label={l.note} value={formatPence(l.amountPence)} />)}
      </Block>
    </div>
  )
}
