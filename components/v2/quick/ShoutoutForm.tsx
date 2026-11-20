'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SHOUTOUT_REASONS, type ShoutoutReason } from '@/lib/v2/shoutout-reasons'
import { ROLE_LABEL } from '@/lib/v2/format'
import { Avatar } from '@/components/v2/ui/primitives'
import { Field, TextArea } from '@/components/v2/ui/form'

export interface Teammate {
  id: string
  name: string
  role: string
  site: string | null
}

/** Figma: Quick actions · Shout-out (66:792). */
export function ShoutoutForm({ team }: { team: Teammate[] }) {
  const router = useRouter()
  const [to, setTo] = useState<Teammate | null>(null)
  const [query, setQuery] = useState('')
  const [reason, setReason] = useState<ShoutoutReason | null>(null)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? team.filter(t => t.name.toLowerCase().includes(q)).slice(0, 8) : []
  }, [team, query])

  async function send() {
    if (!to) return setError('Pick who it’s for.')
    if (!message.trim()) return setError('Say a few words.')
    setSending(true)
    setError(null)
    const res = await fetch('/api/shoutouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toUserId: to.id, reason, message: message.trim() }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSending(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t send. Try again.')
    router.push('/shoutouts')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Who for?</span>
        {to ? (
          <div className="flex items-center gap-3 rounded-2xl border border-gl-hairline bg-gl-surface p-3">
            <Avatar name={to.name} className="size-9 text-xs" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-base font-semibold text-gl-fg">{to.name}</span>
              <span className="truncate text-xs text-gl-muted">
                {[ROLE_LABEL[to.role] ?? to.role, to.site].filter(Boolean).join('  ·  ')}
              </span>
            </span>
            <button type="button" onClick={() => setTo(null)} aria-label="Pick someone else" className="p-1 text-gl-subtle hover:text-gl-fg">
              <X className="size-[18px]" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
              <Search className="size-[18px] shrink-0 text-gl-subtle" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search the team"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none"
              />
            </label>
            {matches.length > 0 && (
              <ul className="overflow-hidden rounded-[14px] border border-gl-hairline bg-gl-surface">
                {matches.map(t => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setTo(t)
                        setQuery('')
                      }}
                      className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-white/[0.04]"
                    >
                      <Avatar name={t.name} className="size-7 text-[10px]" />
                      <span className="truncate text-[15px] text-gl-fg">{t.name}</span>
                      {t.site && <span className="ml-auto shrink-0 text-xs text-gl-subtle">{t.site}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">For being…</span>
        <div className="flex flex-wrap gap-2">
          {SHOUTOUT_REASONS.map(r => (
            <button
              key={r}
              type="button"
              aria-pressed={reason === r}
              onClick={() => setReason(reason === r ? null : r)}
              className={cn(
                'rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors',
                reason === r ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg hover:bg-gl-raised'
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <Field label="Message">
        <TextArea
          value={message}
          onChange={e => setMessage(e.target.value)}
          rows={4}
          maxLength={500}
          placeholder="What did they do?"
        />
      </Field>

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        <button
          type="button"
          onClick={send}
          disabled={sending}
          className="w-full rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
        >
          {sending ? 'Sending…' : 'Send shout-out'}
        </button>
      </div>
    </div>
  )
}
