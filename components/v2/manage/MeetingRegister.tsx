'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/v2/ui/primitives'
import { TextArea } from '@/components/v2/ui/form'
import type { TeamMeeting } from '@/lib/v2/meetings-data'

/** Manager tools on a meeting: tick who came and write the minutes. */
export function MeetingRegister({ meeting }: { meeting: TeamMeeting }) {
  const router = useRouter()
  const [attended, setAttended] = useState<Set<string>>(() => new Set(meeting.attendees.filter(a => a.attended).map(a => a.userId)))
  const [minutes, setMinutes] = useState(meeting.minutes ?? '')
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<'idle' | 'saved' | 'error'>('idle')

  async function save() {
    setBusy(true)
    setState('idle')
    const res = await fetch(`/api/team-meetings/${meeting.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ attendedIds: Array.from(attended), minutes }),
    }).catch(() => null)
    setBusy(false)
    setState(res?.ok ? 'saved' : 'error')
    if (res?.ok) router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      {meeting.attendees.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-learn">Who came</h2>
          <div className="overflow-hidden rounded-[18px] border border-gl-hairline bg-gl-surface">
            {meeting.attendees.map(a => {
              const on = attended.has(a.userId)
              return (
                <button
                  key={a.userId}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() =>
                    setAttended(s => {
                      const n = new Set(s)
                      if (n.has(a.userId)) n.delete(a.userId)
                      else n.add(a.userId)
                      return n
                    })
                  }
                  className="flex w-full items-center gap-3 border-b border-gl-hairline px-3.5 py-2.5 text-left last:border-0"
                >
                  <Avatar name={a.name} className="size-8 text-[10px]" />
                  <span className="flex-1 text-[15px] text-gl-fg">{a.name}</span>
                  <span className={cn('flex size-6 items-center justify-center rounded-md border-2', on ? 'border-gl-green bg-gl-green text-gl-ink' : 'border-gl-subtle')}>
                    {on && <Check className="size-4" strokeWidth={3} />}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-learn">Minutes</h2>
        <TextArea value={minutes} onChange={e => setMinutes(e.target.value)} rows={8} placeholder="What was decided, who's doing what by when" aria-label="Minutes" />
      </section>
      {state === 'error' && <p className="text-[13px] text-gl-red">That didn&apos;t save. Try again.</p>}
      {state === 'saved' && <p className="text-[13px] text-gl-green">Saved. Everyone invited can read the minutes.</p>}
      <button type="button" onClick={save} disabled={busy} className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
        {busy ? 'Saving…' : 'Save register and minutes'}
      </button>
    </div>
  )
}
