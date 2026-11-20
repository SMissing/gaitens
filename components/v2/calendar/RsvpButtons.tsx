'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EventRsvpStatus } from '@/types/database'

const OPTIONS: { status: EventRsvpStatus; label: string }[] = [
  { status: 'going', label: "I'm going" },
  { status: 'maybe', label: 'Maybe' },
  { status: 'not_going', label: "Can't" },
]

/** Figma: Event RSVP row (62:499). The chosen answer turns yellow with a tick. */
export function RsvpButtons({ eventId, current }: { eventId: string; current: EventRsvpStatus | null }) {
  const router = useRouter()
  const [status, setStatus] = useState(current)
  const [saving, setSaving] = useState<EventRsvpStatus | null>(null)
  const [error, setError] = useState(false)
  const [, startTransition] = useTransition()

  async function choose(next: EventRsvpStatus) {
    if (next === status || saving) return
    const previous = status
    setStatus(next)
    setSaving(next)
    setError(false)
    const res = await fetch(`/api/upcoming-events/${eventId}/rsvp`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    }).catch(() => null)
    setSaving(null)
    if (!res?.ok) {
      setStatus(previous)
      setError(true)
      return
    }
    startTransition(() => router.refresh())
  }

  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="Are you going?" className="flex gap-2">
        {OPTIONS.map(({ status: value, label }) => {
          const on = status === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(value)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-[14px] px-4 py-[15px] text-base font-semibold transition-colors',
                value === 'going' && 'flex-1',
                on ? 'bg-gl-yellow text-gl-ink' : 'bg-gl-raised text-gl-fg hover:bg-white/15'
              )}
            >
              {on && <Check className="size-[18px]" strokeWidth={2.6} />}
              {label}
            </button>
          )
        })}
      </div>
      {error && <p className="text-[13px] text-gl-red">That didn&apos;t save. Try again.</p>}
    </div>
  )
}
