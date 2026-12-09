'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { formatPence, parsePence, type Denomination } from '@/lib/v2/cash-up'

/** Pence → what goes in a money box: 1250 → "12.50", 1200 → "12" */
export const penceToInput = (p: number | null) => (p == null ? '' : p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2))

/**
 * A big £ box using the phone's decimal keyboard. Holds its own text so "12." can be typed,
 * and reports pence (or null while it isn't a valid amount).
 */
export function MoneyField({
  value,
  onChange,
  label,
  size = 'lg',
  autoFocus,
  placeholder = '0.00',
}: {
  value: number | null
  /** Pence, or null while empty or unreadable; raw is the text as typed (to tell empty from unreadable) */
  onChange: (pence: number | null, raw: string) => void
  label: string
  size?: 'lg' | 'md'
  autoFocus?: boolean
  placeholder?: string
}) {
  const [text, setText] = useState(penceToInput(value))
  // Follow outside changes (e.g. "Same as last time") without fighting the typing
  useEffect(() => {
    if (parsePence(text) !== value) setText(penceToInput(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  const invalid = text.trim() !== '' && parsePence(text) == null

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-gl-muted">{label}</span>
      <span
        className={cn(
          'flex items-center gap-1 rounded-[18px] border bg-gl-surface px-4 transition-colors focus-within:border-white/40',
          invalid ? 'border-gl-red' : 'border-gl-hairline',
          size === 'lg' ? 'py-3' : 'py-2'
        )}
      >
        <span className={cn('font-display font-black text-gl-muted', size === 'lg' ? 'text-[40px]' : 'text-2xl')}>£</span>
        <input
          value={text}
          autoFocus={autoFocus}
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="next"
          placeholder={placeholder}
          aria-invalid={invalid}
          onChange={e => {
            // Nothing is stripped: "-3" or "1e3" must show as wrong, not quietly become £3 or £13
            const t = e.target.value
            setText(t)
            onChange(t.trim() === '' ? null : parsePence(t), t)
          }}
          className={cn(
            'w-full min-w-0 bg-transparent font-display font-black tabular-nums text-gl-fg placeholder:text-gl-subtle/60 focus:outline-none',
            size === 'lg' ? 'text-[44px] leading-[52px]' : 'text-[28px] leading-9'
          )}
        />
      </span>
      {invalid && <span className="text-[13px] text-gl-red">That doesn’t look like an amount. Try 12.50</span>}
    </label>
  )
}

/** Coin and note colours, roughly like the real thing */
const ART: Record<string, { face: string; rim: string; ink: string }> = {
  '1p': { face: '#C9733A', rim: '#8E4A1F', ink: '#3B1A06' },
  '2p': { face: '#C9733A', rim: '#8E4A1F', ink: '#3B1A06' },
  '5p': { face: '#D9DDE2', rim: '#9AA1A9', ink: '#2A2F35' },
  '10p': { face: '#D9DDE2', rim: '#9AA1A9', ink: '#2A2F35' },
  '20p': { face: '#D9DDE2', rim: '#9AA1A9', ink: '#2A2F35' },
  '50p': { face: '#D9DDE2', rim: '#9AA1A9', ink: '#2A2F35' },
  '£1': { face: '#E8C45A', rim: '#B8902C', ink: '#3D2D05' },
  '£2': { face: '#D9DDE2', rim: '#E8C45A', ink: '#2A2F35' },
  '£5': { face: '#3FB8A9', rim: '#1F7D72', ink: '#062C27' },
  '£10': { face: '#F08A3C', rim: '#B85A16', ink: '#3A1703' },
  '£20': { face: '#9B6BD8', rim: '#6A3FA6', ink: '#1E0B38' },
  '£50': { face: '#E2544E', rim: '#A52B26', ink: '#3A0705' },
}

/** CSS coin (heptagon for 20p/50p, like the real ones) or banknote */
export function MoneyArt({ denom, bump }: { denom: Denomination; bump: number }) {
  const a = ART[denom.key]
  const small = ['1p', '5p', '20p'].includes(denom.key)
  const heptagon = denom.key === '20p' || denom.key === '50p'
  return (
    <div key={bump} className="cu-bump flex h-[148px] items-center justify-center">
      {denom.kind === 'coin' ? (
        <div
          className={cn('flex items-center justify-center font-display font-black shadow-[0_18px_40px_-12px_rgba(0,0,0,0.8)]', small ? 'size-[112px] text-[34px]' : 'size-[140px] text-[42px]')}
          style={{
            background: `radial-gradient(circle at 35% 30%, ${a.face}, ${a.rim})`,
            color: a.ink,
            borderRadius: heptagon ? 0 : '9999px',
            clipPath: heptagon ? 'polygon(50% 0%, 90% 20%, 100% 62%, 75% 100%, 25% 100%, 0% 62%, 10% 20%)' : undefined,
            boxShadow: heptagon ? undefined : `inset 0 0 0 6px ${a.rim}`,
          }}
        >
          {denom.label}
        </div>
      ) : (
        <div
          className="relative flex h-[120px] w-[230px] items-center justify-between overflow-hidden rounded-[14px] px-5 font-display font-black shadow-[0_18px_40px_-12px_rgba(0,0,0,0.8)]"
          style={{ background: `linear-gradient(120deg, ${a.face}, ${a.rim})`, color: a.ink }}
        >
          <span className="text-[44px] leading-none">{denom.label}</span>
          <span className="size-[72px] rounded-full border-[3px] opacity-40" style={{ borderColor: a.ink }} />
          <span className="absolute bottom-2 left-5 text-[10px] font-bold uppercase tracking-[0.2em] opacity-60">Bank of England</span>
        </div>
      )}
    </div>
  )
}

/** A big tappable choice (venue, till, date) */
export function BigChoice({ selected, onClick, children, className }: { selected: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-[18px] border px-4 py-4 text-left text-lg font-semibold transition-[transform,background-color,border-color] active:scale-[0.98]',
        selected ? 'border-gl-yellow bg-gl-yellow/[0.12] text-gl-fg' : 'border-gl-hairline bg-gl-surface text-gl-fg hover:border-white/20',
        className
      )}
    >
      {children}
    </button>
  )
}

export function StepTitle({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 pb-5">
      {kicker && <p className="font-display text-sm font-bold uppercase tracking-[0.12em] text-gl-green">{kicker}</p>}
      <h1 className="font-display text-[34px] font-black uppercase leading-[36px] text-gl-fg">{title}</h1>
      {children && <p className="text-[15px] text-gl-muted">{children}</p>}
    </div>
  )
}

export function Signed({ pence, className }: { pence: number; className?: string }) {
  return (
    <span className={cn(pence > 0 ? 'text-gl-green' : pence < 0 ? 'text-gl-red' : 'text-gl-fg', className)}>
      {formatPence(pence, { signed: true })}
    </span>
  )
}

/** "£3.00 up" / "£3.00 down" / "Spot on" */
export function resultWords(pence: number) {
  if (pence === 0) return 'Spot on'
  return `${formatPence(Math.abs(pence))} ${pence > 0 ? 'up' : 'down'}`
}
