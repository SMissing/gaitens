'use client'

import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Choice: the answer button for forms (Figma: Choice 173:1002). Replaces answer pills;
 * pills stay for filters and status only.
 *
 *   Row  → 44px, label only (optional 16px icon)
 *   Tile → 76px, 22px icon on top, label below
 *   Default  → #1c1c1c, label #d4d4d4 Medium
 *   Selected → #262626, 1.5px inside border #f5f5f5, label #f5f5f5 SemiBold
 *
 * Labels sit on one line and truncate with … rather than spill.
 */
export function Choice({
  label,
  icon,
  size = 'row',
  selected,
  multiple = false,
  onSelect,
  tabIndex,
  buttonRef,
  onKeyDown,
}: {
  label: string
  icon?: ReactNode
  size?: 'row' | 'tile'
  selected: boolean
  /** Checkbox semantics instead of radio */
  multiple?: boolean
  onSelect: () => void
  tabIndex?: number
  buttonRef?: (el: HTMLButtonElement | null) => void
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      role={multiple ? 'checkbox' : 'radio'}
      aria-checked={selected}
      tabIndex={tabIndex}
      title={label}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={cn(
        'squircle flex min-w-0 items-center justify-center overflow-hidden rounded-[14px] transition-[background-color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gl-yellow',
        size === 'row' ? 'h-11 gap-1.5 px-1 [&_svg]:size-4' : 'h-[76px] flex-col gap-2 px-2 py-3 [&_svg]:size-[22px]',
        selected
          ? 'bg-[#262626] text-gl-fg shadow-[inset_0_0_0_1.5px_#f5f5f5]'
          : 'bg-[#1c1c1c] text-[#d4d4d4] hover:bg-[#222222]'
      )}
    >
      {icon && <span className="flex shrink-0 [&_svg]:shrink-0">{icon}</span>}
      <span
        className={cn(
          'min-w-0 max-w-full truncate text-center',
          size === 'row' ? 'text-sm' : 'text-[13px]',
          selected ? 'font-semibold' : 'font-medium'
        )}
      >
        {label}
      </span>
    </button>
  )
}

export interface ChoiceOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
}

/**
 * A group of Choice buttons laid out by the Figma rules: 2–4 options in one row of equal
 * widths, 5 or more three to a row (empty cells stay empty). Single choice is a radio
 * group with arrow-key movement; pass `multiple` for checkboxes.
 */
export function ChoiceGroup<T extends string>({
  label,
  options,
  size = 'row',
  ...rest
}: {
  /** Accessible name for the group */
  label: string
  options: ChoiceOption<T>[]
  size?: 'row' | 'tile'
} & (
  | {
      multiple?: false
      value: T | null
      onChange: (value: T) => void
      /** Optional answers: tapping the picked option again calls this to clear it */
      onClear?: () => void
    }
  | { multiple: true; value: T[]; onChange: (value: T[]) => void }
)) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const cols = options.length <= 4 ? options.length : 3

  const isSelected = (v: T) => (rest.multiple ? rest.value.includes(v) : rest.value === v)
  const select = (v: T) => {
    if (rest.multiple) rest.onChange(rest.value.includes(v) ? rest.value.filter(x => x !== v) : [...rest.value, v])
    else if (rest.value === v && rest.onClear) rest.onClear()
    else rest.onChange(v)
  }

  // Roving focus for radio groups: the selected option (or the first) is the tab stop
  const focusIndex = rest.multiple ? -1 : Math.max(0, options.findIndex(o => o.value === rest.value))

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (rest.multiple) return
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + options.length) % options.length
    refs.current[next]?.focus()
    select(options[next].value)
  }

  return (
    <div
      role={rest.multiple ? 'group' : 'radiogroup'}
      aria-label={label}
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {options.map((o, i) => (
        <Choice
          key={o.value}
          label={o.label}
          icon={o.icon}
          size={size}
          multiple={rest.multiple}
          selected={isSelected(o.value)}
          onSelect={() => select(o.value)}
          tabIndex={rest.multiple ? undefined : i === focusIndex ? 0 : -1}
          buttonRef={el => {
            refs.current[i] = el
          }}
          onKeyDown={e => onKeyDown(e, i)}
        />
      ))}
    </div>
  )
}
