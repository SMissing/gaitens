'use client'

import { useEffect, useState } from 'react'
import { Plus, Receipt, Trash2, Wallet } from 'lucide-react'
import { formatPence } from '@/lib/v2/cash-up'
import { TextInput } from '@/components/v2/ui/form'
import { MoneyField, StepTitle } from '../parts'

export interface MoneyLine {
  amountPence: number
  note: string
}

const COPY = {
  receipt: {
    kicker: 'Receipts',
    title: 'Any receipts?',
    hint: 'Add each receipt in the till, one at a time.',
    noteLabel: 'What was it? (optional)',
    notePlaceholder: 'e.g. Cash & carry',
    empty: 'No receipts yet. If there aren’t any, just tap Next.',
    add: 'Add receipt',
  },
  payout: {
    kicker: 'Other cash out',
    title: 'Any other cash out?',
    hint: 'Money taken out of the till today for anything else. Say what each one was for.',
    noteLabel: 'What was it for?',
    notePlaceholder: 'e.g. Milk, window cleaner, staff tips',
    empty: 'Nothing taken out? Just tap Next.',
    add: 'Add cash out',
  },
} as const

/** Receipts or other cash out: add a line at a time (amount, and what it was) */
export function LinesStep({
  kind,
  lines,
  onChange,
  onBlocked,
}: {
  kind: 'receipt' | 'payout'
  lines: MoneyLine[]
  onChange: (lines: MoneyLine[]) => void
  /** Something half-typed that hasn't been added: hold Next so it isn't lost */
  onBlocked: (message: string | null) => void
}) {
  const copy = COPY[kind]
  const [amount, setAmount] = useState<number | null>(null)
  const [amountRaw, setAmountRaw] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [formKey, setFormKey] = useState(0)
  const total = lines.reduce((s, l) => s + l.amountPence, 0)
  // Anything typed counts, even an amount that can't be read yet, so nothing is dropped by tapping Next
  const halfTyped = amountRaw.trim() !== '' || note.trim() !== ''

  useEffect(() => onBlocked(halfTyped ? `Tap “${copy.add}” first, or clear it` : null), [halfTyped, copy.add, onBlocked])

  function add() {
    if (amount == null || amount === 0) return setError(amountRaw.trim() ? 'That amount doesn’t look right. Try 12.50' : 'Put in how much it was.')
    if (kind === 'payout' && !note.trim()) return setError('Say what it was for.')
    onChange([...lines, { amountPence: amount, note: note.trim() }])
    setAmount(null)
    setAmountRaw('')
    setNote('')
    setError(null)
    setFormKey(k => k + 1)
  }

  const Icon = kind === 'receipt' ? Receipt : Wallet

  return (
    <div className="flex flex-col">
      <StepTitle kicker={copy.kicker} title={copy.title}>
        {copy.hint}
      </StepTitle>

      <form
        key={formKey}
        className="flex flex-col gap-3 rounded-[20px] border border-gl-hairline bg-gl-surface/60 p-3.5"
        onSubmit={e => {
          e.preventDefault()
          add()
        }}
      >
        <MoneyField
          label="Amount"
          value={amount}
          onChange={(p, raw) => {
            setAmount(p)
            setAmountRaw(raw)
          }}
          size="md"
        />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-gl-muted">{copy.noteLabel}</span>
          <TextInput value={note} onChange={e => setNote(e.target.value)} maxLength={120} placeholder={copy.notePlaceholder} enterKeyHint="done" />
        </label>
        {error && <p className="text-[13px] font-semibold text-gl-red">{error}</p>}
        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-fg px-4 py-3.5 text-base font-semibold text-gl-ink active:scale-[0.98]"
        >
          <Plus className="size-5" strokeWidth={2.6} /> {copy.add}
        </button>
      </form>

      <div className="mt-5 flex flex-col gap-2">
        {lines.length === 0 ? (
          <p className="text-center text-[15px] text-gl-subtle">{copy.empty}</p>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {lines.map((l, i) => (
                <li key={i} className="cu-pop flex items-center gap-3 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
                  <Icon className="size-5 shrink-0 text-gl-muted" />
                  <span className="min-w-0 flex-1 truncate text-[15px] text-gl-fg">{l.note || 'Receipt'}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-gl-fg">{formatPence(l.amountPence)}</span>
                  <button
                    type="button"
                    onClick={() => onChange(lines.filter((_, j) => j !== i))}
                    aria-label={`Remove ${l.note || 'receipt'} ${formatPence(l.amountPence)}`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-gl-muted hover:bg-white/[0.06] hover:text-gl-red"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="pt-1 text-right text-[15px] text-gl-muted">
              {lines.length} {kind === 'receipt' ? `receipt${lines.length === 1 ? '' : 's'}` : `item${lines.length === 1 ? '' : 's'}`} ·{' '}
              <span className="font-semibold text-gl-fg">{formatPence(total)}</span>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
