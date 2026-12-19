'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Ban, BadgeCheck, Check, CheckCircle2, Pencil, Users, Wine, X } from 'lucide-react'
import { ChoiceGroup, type ChoiceOption } from '@/components/v2/ui/Choice'
import { SectionLabel } from '@/components/v2/ui/primitives'
import { TextArea } from '@/components/v2/ui/form'
import {
  ITEM_LABEL,
  REASON_SHORT,
  REFUSAL_ITEMS,
  REFUSAL_VENUES,
  longWhen,
  type RefusalItem,
  type RefusalReason,
  type RefusalVenue,
} from '@/lib/v2/refusals'

const REASON_ICON: Record<RefusalReason, ReactNode> = {
  no_id: <X />,
  fake_id: <BadgeCheck />,
  too_drunk: <Wine />,
  proxy: <Users />,
  barred: <Ban />,
  other: <Pencil />,
}

const REASONS: ChoiceOption<RefusalReason>[] = (Object.keys(REASON_SHORT) as RefusalReason[]).map(r => ({
  value: r,
  label: REASON_SHORT[r],
  icon: REASON_ICON[r],
}))
const ITEMS: ChoiceOption<RefusalItem>[] = REFUSAL_ITEMS.map(i => ({ value: i, label: ITEM_LABEL[i] }))
const VENUE_OPTIONS: ChoiceOption<RefusalVenue>[] = REFUSAL_VENUES.map(v => ({ value: v, label: v }))

/** "Spirits  ·  Tue 15 Dec  ·  21:42", ticking over each minute */
function useNow() {
  // Set after mount so the server render and the first client render match
  const [now, setNow] = useState<string | null>(null)
  useEffect(() => {
    setNow(new Date().toISOString())
    const t = setInterval(() => setNow(new Date().toISOString()), 30_000)
    return () => clearInterval(t)
  }, [])
  return now
}

/**
 * Figma: Log a refusal (136:367). Three taps: why, what they tried to buy, log it.
 * Venue comes from the person's site (they can change it); name and time are added by the server.
 */
export function RefusalForm({ homeVenue }: { homeVenue: RefusalVenue | null }) {
  const now = useNow()
  const [venue, setVenue] = useState<RefusalVenue | null>(homeVenue)
  const [pickVenue, setPickVenue] = useState(homeVenue == null)
  const [reason, setReason] = useState<RefusalReason | null>(null)
  const [item, setItem] = useState<RefusalItem | null>('alcohol')
  const [description, setDescription] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function submit() {
    if (!venue) return setError('Pick the venue you’re at.')
    if (!reason) return setError('Pick why you refused.')
    if (!item) return setError('Pick what they tried to buy.')
    setSending(true)
    setError(null)
    const res = await fetch('/api/refusals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ venue, reason, item, description: description.trim() || null }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSending(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    setSent(true)
  }

  function again() {
    setReason(null)
    setItem('alcohol')
    setDescription('')
    setSent(false)
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[20px] gl-card bg-gl-surface px-6 py-10 text-center">
        <CheckCircle2 className="size-12 text-gl-green" />
        <h2 className="text-xl font-bold text-gl-fg">Refusal logged</h2>
        <p className="text-[15px] text-gl-muted">Thanks. It’s on the {venue} log with your name and the time.</p>
        <div className="mt-2 flex gap-2.5">
          <button type="button" onClick={again} className="squircle rounded-[14px] bg-gl-raised px-5 py-3 text-[15px] font-semibold text-gl-fg">
            Log another
          </button>
          <Link href="/dashboard" className="squircle rounded-[14px] bg-gl-raised px-5 py-3 text-[15px] font-semibold text-gl-fg">
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <p className="-mt-3 pb-4 text-[15px] text-gl-muted">
        {[venue, now && longWhen(now)].filter(Boolean).join('  ·  ')}
        {!pickVenue && (
          <>
            {'  ·  '}
            <button type="button" onClick={() => setPickVenue(true)} className="font-medium text-gl-fg underline-offset-2 hover:underline">
              Change
            </button>
          </>
        )}
      </p>

      {pickVenue && (
        <section className="pb-[22px]">
          <SectionLabel className="text-gl-you">Where are you?</SectionLabel>
          <ChoiceGroup label="Venue" options={VENUE_OPTIONS} value={venue} onChange={setVenue} />
        </section>
      )}

      <section className="pb-[22px]">
        <SectionLabel className="text-gl-you">Why did you refuse?</SectionLabel>
        <ChoiceGroup label="Why did you refuse?" size="tile" options={REASONS} value={reason} onChange={setReason} />
      </section>

      <section className="pb-[22px]">
        <SectionLabel className="text-gl-you">What did they try to buy?</SectionLabel>
        <ChoiceGroup label="What did they try to buy?" options={ITEMS} value={item} onChange={setItem} />
      </section>

      <section className="pb-[22px]">
        <label htmlFor="refusal-description" className="block pb-2.5 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">
          Description{'  '}
          <span className="whitespace-pre">(optional)</span>
        </label>
        <TextArea
          id="refusal-description"
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={2}
          maxLength={500}
          placeholder={'Appearance only, no names. e.g. "Male, early 20s, grey hoodie"'}
          className="text-sm"
        />
      </section>

      {error && (
        <p role="alert" className="pb-3 text-[13px] text-gl-red">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2 pb-[22px]">
        <button
          type="button"
          onClick={submit}
          disabled={sending}
          className="squircle flex items-center justify-center gap-2 rounded-[12px] bg-gl-yellow px-3.5 py-[13px] text-[15px] font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-50"
        >
          <Check className="size-[18px]" strokeWidth={2.4} />
          {sending ? 'Logging…' : 'Log refusal'}
        </button>
        <p className="text-center text-xs text-gl-subtle">Your name, venue and the time are added for you.</p>
      </div>
    </div>
  )
}
