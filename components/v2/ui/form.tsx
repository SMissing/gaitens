'use client'

import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Label above a control (Figma: Add event "Title", Geist SemiBold 14). */
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string
  hint?: string
  className?: string
  children: ReactNode
}) {
  return (
    <label className={cn('flex flex-col gap-2', className)}>
      <span className="text-sm font-semibold text-gl-fg">{label}</span>
      {children}
      {hint && <span className="text-xs text-gl-subtle">{hint}</span>}
    </label>
  )
}

const control =
  'w-full rounded-[14px] border border-gl-hairline bg-gl-surface p-3.5 text-[15px] text-gl-fg placeholder:text-gl-subtle transition-colors focus:border-white/35 focus:outline-none disabled:opacity-60 [color-scheme:dark]'

export function TextInput({ className, ...props }: ComponentPropsWithoutRef<'input'>) {
  return <input className={cn(control, className)} {...props} />
}

export function TextArea({ className, ...props }: ComponentPropsWithoutRef<'textarea'>) {
  return <textarea className={cn(control, 'resize-none leading-[22px]', className)} {...props} />
}

/** Green on/off switch (Figma: Add event RSVP toggle, 50 × 30). */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors',
        checked ? 'bg-gl-green' : 'bg-gl-raised'
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] size-6 rounded-full bg-white shadow transition-[left]',
          checked ? 'left-[23px]' : 'left-[3px]'
        )}
      />
    </button>
  )
}

/** Card row with a title, a hint and a switch on the right. */
export function ToggleRow({
  title,
  hint,
  checked,
  onChange,
}: {
  title: string
  hint?: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gl-hairline bg-gl-surface p-3.5">
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-[15px] font-semibold text-gl-fg">{title}</span>
        {hint && <span className="text-xs text-gl-muted">{hint}</span>}
      </span>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  )
}
