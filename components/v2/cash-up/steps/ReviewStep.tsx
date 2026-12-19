'use client'

import type { ReactNode } from 'react'
import { Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DENOMINATIONS, VENUE_LABEL, countedPence, formatPence, longDay, tillCashPence, type Counts, type Venue } from '@/lib/v2/cash-up'
import type { MoneyLine } from './LinesStep'
import { StepTitle } from '../parts'

function Block({ title, onEdit, children }: { title: string; onEdit?: () => void; children: ReactNode }) {
  return (
    <section className="rounded-[18px] gl-card bg-gl-surface p-3.5">
      <div className="flex items-center justify-between pb-2">
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-muted">{title}</h2>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold text-gl-fg hover:bg-white/[0.06]"
          >
            <Pencil className="size-3.5" /> Edit
          </button>
        )}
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
  /** The venue's Cash and Card taken for the day; by is who put them in, null if it's this person */
  takings: { cashPence: number; cardPence: number; by: string | null } | null
  replacing: boolean
}

/** Everything on one screen before it's sent, with this till's cash big and an Edit on every part */
export function ReviewStep({
  data,
  goTo,
}: {
  data: ReviewData
  goTo: (step: 'where' | 'when' | 'takings' | 'float' | 'coins' | 'receipts' | 'payouts') => void
}) {
  const counted = countedPence(data.counts)
  const receipts = data.receipts.reduce((s, l) => s + l.amountPence, 0)
  const payouts = data.payouts.reduce((s, l) => s + l.amountPence, 0)
  const tillCash = tillCashPence({
    floatPence: data.floatPence,
    counts: data.counts,
    receipts: data.receipts.map(l => l.amountPence),
    payouts: data.payouts.map(l => l.amountPence),
  })
  const shown = DENOMINATIONS.filter(d => (data.counts[d.key] ?? 0) > 0)

  return (
    <div className="flex flex-col gap-3">
      <StepTitle kicker="Check it over" title="All look right?" />

      <div className="cu-pop flex flex-col items-center gap-1 rounded-[22px] border border-gl-hairline bg-gl-surface px-4 py-6 text-center">
        <span className="text-sm font-semibold uppercase tracking-[0.08em] text-gl-subtle">Cash from this till</span>
        <span className={cn('font-display text-[48px] font-black leading-[50px] tabular-nums', tillCash < 0 ? 'text-gl-red' : 'text-gl-fg')}>
          {formatPence(tillCash)}
        </span>
        <span className="text-[15px] text-gl-muted">Up or down is worked out for the whole venue once every till is in.</span>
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

      <Block title="The sum">
        <Line label="Cash counted" value={formatPence(counted)} />
        <Line label="+ Receipts" value={formatPence(receipts)} />
        <Line label="+ Other cash out" value={formatPence(payouts)} />
        <Line label="− Float" value={formatPence(data.floatPence)} />
        <div className="mt-1 border-t border-gl-hairline pt-1">
          <Line label="Cash from this till" value={formatPence(tillCash)} strong />
        </div>
      </Block>

      {data.takings && (
        <Block title={`${VENUE_LABEL[data.venue]} took`} onEdit={data.takings.by == null ? () => goTo('takings') : undefined}>
          <Line label="Cash taken" value={formatPence(data.takings.cashPence)} strong />
          <Line label="Card taken" value={formatPence(data.takings.cardPence)} strong />
          {data.takings.by && <p className="pt-1 text-[13px] text-gl-subtle">Put in by {data.takings.by}</p>}
        </Block>
      )}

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
        {data.receipts.length === 0 ? (
          <p className="text-[15px] text-gl-muted">None.</p>
        ) : (
          data.receipts.map((l, i) => <Line key={i} label={l.note || 'Receipt'} value={formatPence(l.amountPence)} />)
        )}
      </Block>

      <Block title={`Other cash out (${data.payouts.length})`} onEdit={() => goTo('payouts')}>
        {data.payouts.length === 0 ? (
          <p className="text-[15px] text-gl-muted">None.</p>
        ) : (
          data.payouts.map((l, i) => <Line key={i} label={l.note} value={formatPence(l.amountPence)} />)
        )}
      </Block>
    </div>
  )
}
