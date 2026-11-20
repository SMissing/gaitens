'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers from Figma */
import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { todayKey } from '@/lib/v2/time-off'
import { Field, TextArea, TextInput, ToggleRow } from '@/components/v2/ui/form'
import { VENUES } from '@/components/v2/calendar/EventArt'

const TOPICS = ['Safety', 'Conduct', 'A customer', 'Equipment', 'Something else'] as const
const PLACES = [...VENUES.map(v => ({ key: v.name, label: v.name, sticker: v.sticker as string | null })), { key: 'Elsewhere', label: 'Somewhere else', sticker: null }]

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors',
        on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg hover:bg-gl-raised'
      )}
    >
      {children}
    </button>
  )
}

function StickyAction({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 flex gap-2.5 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
      {children}
    </div>
  )
}

const primary =
  'flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-50'
const secondary =
  'rounded-[14px] bg-gl-raised px-5 py-[15px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15'

/**
 * Figma: Report something (62:536). One place to raise a concern: anonymous by default
 * (anonymous_reports), or switch anonymity off to raise a formal grievance (grievances).
 */
export function ReportForm({ userName }: { userName: string }) {
  const [step, setStep] = useState<1 | 2>(1)
  const [topic, setTopic] = useState<(typeof TOPICS)[number] | null>(null)
  const [place, setPlace] = useState<string | null>(null)
  const [what, setWhat] = useState('')
  const [when, setWhen] = useState(todayKey())
  const [anonymous, setAnonymous] = useState(true)
  // Formal grievance fields (step 2)
  const [relates, setRelates] = useState('')
  const [resolve, setResolve] = useState('')
  const [others, setOthers] = useState('')
  const [done, setDone] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<'report' | 'grievance' | null>(null)

  const subject = [topic, place && place !== 'Elsewhere' ? place : null].filter(Boolean).join(' · ')

  function next() {
    if (!topic) return setError('Pick what it is about.')
    if (!what.trim()) return setError('Tell us what happened.')
    setError(null)
    if (anonymous) return send()
    setStep(2)
  }

  async function send() {
    setSending(true)
    setError(null)
    const res = anonymous
      ? await fetch('/api/anonymous-reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          // anonymous_reports only has a note and a date, so the topic and place lead the note
          body: JSON.stringify({ note: `[${subject || 'Report'}]\n\n${what.trim()}`.slice(0, 2000), reportDate: when }),
        }).catch(() => null)
      : await fetch('/api/grievances', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: subject || 'Grievance',
            content: what.trim(),
            employeeName: userName,
            relatesToEmployment: relates.trim(),
            howToResolve: resolve.trim(),
            otherParties: others.trim() || 'None',
            whatHasBeenDone: done.trim() || 'Nothing yet',
          }),
        }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSending(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t send. Try again.')
    setSent(anonymous ? 'report' : 'grievance')
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[20px] border border-gl-hairline bg-gl-surface px-6 py-10 text-center">
        <CheckCircle2 className="size-12 text-gl-green" />
        <h2 className="text-xl font-bold text-gl-fg">{sent === 'report' ? 'Report sent' : 'Grievance raised'}</h2>
        <p className="text-[15px] text-gl-muted">
          {sent === 'report'
            ? 'It went to the management team without your name on it.'
            : 'The management team will be in touch with you about it.'}
        </p>
        <Link href="/dashboard" className="mt-2 rounded-[14px] bg-gl-raised px-5 py-3 text-[15px] font-semibold text-gl-fg">
          Back to Home
        </Link>
      </div>
    )
  }

  if (step === 2) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-[14px] border border-gl-hairline bg-gl-surface p-3.5 text-sm text-gl-muted">
          This is a formal grievance in your name ({userName}). A few more questions so it can be handled properly.
        </p>
        <Field label="How does it relate to your work?">
          <TextArea value={relates} onChange={e => setRelates(e.target.value)} rows={3} maxLength={1000} />
        </Field>
        <Field label="What would put it right?">
          <TextArea value={resolve} onChange={e => setResolve(e.target.value)} rows={3} maxLength={1000} />
        </Field>
        <Field label="Anyone else involved?" hint="Leave blank if no one">
          <TextInput value={others} onChange={e => setOthers(e.target.value)} maxLength={500} />
        </Field>
        <Field label="What has been done so far?" hint="Leave blank if nothing yet">
          <TextArea value={done} onChange={e => setDone(e.target.value)} rows={2} maxLength={1000} />
        </Field>
        {error && <p className="text-[13px] text-gl-red">{error}</p>}
        <StickyAction>
          <button type="button" onClick={() => setStep(1)} className={secondary}>
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              if (!relates.trim() || !resolve.trim()) return setError('Answer the first two questions.')
              send()
            }}
            disabled={sending}
            className={primary}
          >
            {sending ? 'Sending…' : 'Raise grievance'}
          </button>
        </StickyAction>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">What&apos;s it about?</span>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map(t => (
            <Chip key={t} on={topic === t} onClick={() => setTopic(t)}>
              {t}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Where?</span>
        <div className="flex flex-wrap gap-2">
          {PLACES.map(p => (
            <Chip key={p.key} on={place === p.key} onClick={() => setPlace(p.key)}>
              {p.sticker && <img src={p.sticker} alt="" width={16} height={16} className="size-4 max-w-none" />}
              {p.label}
            </Chip>
          ))}
        </div>
      </div>

      <Field label="What happened?">
        <TextArea
          value={what}
          onChange={e => setWhat(e.target.value)}
          rows={5}
          maxLength={1900}
          placeholder="Tell us in your own words. Dates and times help."
        />
      </Field>

      <Field label="When?">
        <TextInput type="date" value={when} max={todayKey()} onChange={e => setWhen(e.target.value)} />
      </Field>

      <ToggleRow
        title="Stay anonymous"
        hint="Your name is hidden from everyone. Turn off to raise a formal grievance."
        checked={anonymous}
        onChange={setAnonymous}
      />

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <StickyAction>
        <button type="button" onClick={next} disabled={sending} className={primary}>
          {sending ? 'Sending…' : anonymous ? 'Send report' : 'Next'}
        </button>
      </StickyAction>
    </div>
  )
}
