'use client'

import { useEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { bagValueToCount, formatPence, parseCount, type Denomination } from '@/lib/v2/cash-up'
import { MoneyArt, MoneyField, StepTitle } from '../parts'

/** Hold a button to keep counting: a press steps once, holding repeats faster and faster */
function useHold(action: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef(action)
  latest.current = action
  const stop = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => stop, [])
  const start = () => {
    latest.current()
    let delay = 380
    const tick = () => {
      latest.current()
      delay = Math.max(60, delay * 0.8)
      timer.current = setTimeout(tick, delay)
    }
    timer.current = setTimeout(tick, delay)
  }
  return {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault()
      start()
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }
}

/** One card per coin or note: how many have you got? */
export function DenominationStep({
  denom,
  index,
  count,
  onChange,
  onBlocked,
}: {
  denom: Denomination
  index: number
  count: number
  onChange: (n: number) => void
  /** True while what's typed can't be read as a count (bad bag value, "1.5" coins), so the flow holds Next */
  onBlocked: (blocked: boolean) => void
}) {
  const [byBag, setByBag] = useState(false)
  const [bagPence, setBagPence] = useState<number | null>(count ? count * denom.pence : null)
  const [bagRaw, setBagRaw] = useState('')
  // While typing a count: the text as typed, and whether it was refused
  const [typing, setTyping] = useState(false)
  const [countText, setCountText] = useState('')
  const [countBad, setCountBad] = useState(false)
  const [bump, setBump] = useState(0)
  const set = (n: number) => {
    onChange(Math.max(0, Math.min(100_000, n)))
    setBump(b => b + 1)
  }
  const minus = useHold(() => set(count - 1))
  const plus = useHold(() => set(count + 1))
  const bagCount = bagPence == null ? null : bagValueToCount(denom.key, bagPence)
  const plural = denom.kind === 'coin' ? 'coins' : 'notes'
  const bagUnreadable = bagRaw.trim() !== '' && bagPence == null
  const blocked = byBag ? bagUnreadable || (bagPence != null && bagCount == null) : typing && countBad
  useEffect(() => onBlocked(blocked), [blocked, onBlocked])

  return (
    <div className="flex flex-col">
      <StepTitle kicker={`Coins & notes · ${index + 1} of 12`} title={`How many ${denom.label} ${denom.kind === 'coin' ? 'coins' : 'notes'}?`} />
      <MoneyArt denom={denom} bump={bump} />

      {denom.kind === 'coin' && (
        <div role="radiogroup" aria-label="Count by" className="mx-auto mt-4 flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]">
          {[
            { on: !byBag, label: `Count ${plural}` },
            { on: byBag, label: 'By bag value' },
          ].map((o, i) => (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={o.on}
              onClick={() => {
                setByBag(i === 1)
                setBagPence(count ? count * denom.pence : null)
                setBagRaw('')
                setTyping(false)
                setCountBad(false)
              }}
              className={cn('rounded-[9px] px-3.5 py-2 text-sm font-semibold', o.on ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted')}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {byBag ? (
        <div className="mt-5 flex flex-col gap-2">
          <MoneyField
            label={`Value of ${denom.label} coins`}
            value={bagPence}
            onChange={(p, raw) => {
              setBagPence(p)
              setBagRaw(raw)
              // Only an empty box means none; unreadable text leaves the count alone and holds Next
              if (raw.trim() === '') return onChange(0)
              const n = p == null ? null : bagValueToCount(denom.key, p)
              if (n != null) onChange(n)
            }}
          />
          {bagUnreadable ? null : bagPence != null && bagCount == null ? (
            <p className="text-[15px] font-semibold text-gl-red">That’s not a whole number of {denom.label} coins. Check the bag.</p>
          ) : (
            <p className="text-[15px] text-gl-muted">
              That’s <span className="font-semibold text-gl-fg">{bagCount ?? 0}</span> coins
            </p>
          )}
        </div>
      ) : (
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            aria-label={`One less ${denom.label}`}
            disabled={count === 0}
            {...minus}
            className="flex size-[72px] shrink-0 touch-none select-none items-center justify-center rounded-full bg-gl-raised text-gl-fg transition-transform active:scale-90 disabled:opacity-30"
          >
            <Minus className="size-8" strokeWidth={2.6} />
          </button>
          {typing ? (
            <input
              autoFocus
              inputMode="numeric"
              aria-label={`Number of ${denom.label} ${plural}`}
              aria-invalid={countBad}
              value={countText}
              onChange={e => {
                setCountText(e.target.value)
                setCountBad(parseCount(e.target.value) == null)
              }}
              onBlur={() => {
                // "1.5" or "1e3" isn't read as 15 or 13: it stays open and red until fixed
                const n = parseCount(countText)
                if (n == null) return setCountBad(true)
                set(n)
                setTyping(false)
              }}
              onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              className={cn(
                'w-full min-w-0 rounded-[18px] border bg-gl-surface py-1 text-center font-display text-[64px] font-black tabular-nums text-gl-fg focus:outline-none',
                countBad ? 'border-gl-red' : 'border-white/40'
              )}
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setCountText(count ? String(count) : '')
                setCountBad(false)
                setTyping(true)
              }}
              aria-label={`${count} ${denom.label}s. Tap to type`}
              className="min-w-0 flex-1 rounded-[18px] py-1 text-center font-display text-[72px] font-black leading-[80px] tabular-nums text-gl-fg hover:bg-white/[0.04]"
            >
              {count}
            </button>
          )}
          <button
            type="button"
            aria-label={`One more ${denom.label}`}
            {...plus}
            className="flex size-[72px] shrink-0 touch-none select-none items-center justify-center rounded-full bg-gl-yellow text-gl-ink transition-transform active:scale-90"
          >
            <Plus className="size-8" strokeWidth={2.6} />
          </button>
        </div>
      )}

      {!byBag && typing && countBad && (
        <p className="mt-3 text-center text-[15px] font-semibold text-gl-red">Whole {plural} only, e.g. 15</p>
      )}

      {!byBag && (
        <div className="mt-4 flex justify-center gap-2">
          {[5, 10, 20].map(n => (
            <button
              key={n}
              type="button"
              onClick={() => set(count + n)}
              className="rounded-full border border-gl-hairline bg-gl-surface px-4 py-2 text-sm font-semibold text-gl-fg active:scale-95"
            >
              +{n}
            </button>
          ))}
          {count > 0 && (
            <button type="button" onClick={() => set(0)} className="rounded-full px-4 py-2 text-sm font-semibold text-gl-muted active:scale-95">
              Clear
            </button>
          )}
        </div>
      )}

      <p className="mt-5 text-center text-lg text-gl-muted">
        {count} × {denom.label} = <span className="font-semibold text-gl-fg">{formatPence(count * denom.pence)}</span>
      </p>
      {count === 0 && <p className="mt-1 text-center text-sm text-gl-subtle">None? Leave it at 0 and tap Next.</p>}
    </div>
  )
}
