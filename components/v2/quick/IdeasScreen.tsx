'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'
import { Field, TextArea, TextInput } from '@/components/v2/ui/form'
import type { Idea } from '@/types/database'

export interface IdeaRow extends Idea {
  voteTotal: number
  userVote: 1 | -1 | null
  authorName: string | null
}

const STATUS_PILL: Partial<Record<Idea['status'], { label: string; className: string }>> = {
  under_review: { label: 'Under review', className: 'bg-gl-amber/[0.16] text-gl-amber' },
  implemented: { label: 'Done', className: 'bg-gl-green/[0.14] text-gl-green' },
  rejected: { label: 'Not doing', className: 'bg-gl-raised text-gl-subtle' },
}

const VENUE_OPTIONS: Idea['venue'][] = ['All', 'Garrison', 'Spirits', 'Bassment']

function IdeaCard({ idea }: { idea: IdeaRow }) {
  const router = useRouter()
  const [myVote, setMyVote] = useState<1 | -1 | null>(idea.userVote)
  const [total, setTotal] = useState(idea.voteTotal)
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState(false)

  /** Tap thumbs up or down; tapping the one you already chose takes your vote back. */
  async function vote(dir: 1 | -1) {
    if (busy) return
    const prev = myVote
    const next = prev === dir ? null : dir
    // Optimistic: the total moves by the difference between the new and old vote
    const delta = (next ?? 0) - (prev ?? 0)
    setMyVote(next)
    setTotal(t => t + delta)
    setBusy(true)
    const res = await fetch(`/api/ideas/${idea.id}/votes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vote: next === 1 ? 'up' : next === -1 ? 'down' : 'remove' }),
    }).catch(() => null)
    setBusy(false)
    if (!res?.ok) {
      setMyVote(prev)
      setTotal(t => t - delta)
      return
    }
    router.refresh()
  }

  const pill = STATUS_PILL[idea.status]
  return (
    <Surface className="flex items-start gap-3.5 p-3">
      <span className="flex shrink-0 flex-col gap-1.5">
        <button
          type="button"
          onClick={() => vote(1)}
          aria-pressed={myVote === 1}
          aria-label={myVote === 1 ? 'Remove your up vote' : 'Vote this up'}
          className={cn(
            'flex size-[52px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors',
            myVote === 1
              ? 'bg-gl-green/[0.16] text-gl-green ring-1 ring-inset ring-gl-green/50'
              : 'bg-gl-raised text-gl-fg hover:bg-white/15'
          )}
        >
          <ThumbsUp className="size-4" strokeWidth={2.4} />
          <span className="text-[13px] font-bold leading-none">{total}</span>
        </button>
        <button
          type="button"
          onClick={() => vote(-1)}
          aria-pressed={myVote === -1}
          aria-label={myVote === -1 ? 'Remove your down vote' : 'Vote this down'}
          className={cn(
            'flex h-9 w-[52px] items-center justify-center rounded-xl transition-colors',
            myVote === -1
              ? 'bg-gl-red/[0.16] text-gl-red ring-1 ring-inset ring-gl-red/50'
              : 'bg-gl-raised text-gl-muted hover:bg-white/15 hover:text-gl-fg'
          )}
        >
          <ThumbsDown className="size-4" strokeWidth={2.4} />
        </button>
      </span>
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        aria-expanded={expanded}
        className="flex min-w-0 flex-1 flex-col gap-1 self-center text-left"
      >
        <span className="text-[15px] font-semibold leading-5 tracking-[-0.01em] text-gl-fg">{idea.title}</span>
        {idea.description && (
          <span className={cn('whitespace-pre-line text-[13px] leading-[18px] text-gl-muted', !expanded && 'line-clamp-2')}>
            {idea.description}
          </span>
        )}
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-gl-muted">
          <span className="truncate">
            {[idea.authorName?.split(' ')[0], idea.venue === 'All' ? 'All venues' : idea.venue].filter(Boolean).join('  ·  ')}
          </span>
          {pill && <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', pill.className)}>{pill.label}</span>}
        </span>
      </button>
    </Surface>
  )
}

function ShareIdeaSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const [venue, setVenue] = useState<Idea['venue']>('All')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    if (!title.trim() || !description.trim()) return setError('Give it a title and a line on why.')
    setSending(true)
    setError(null)
    const res = await fetch('/api/ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ venue, title: title.trim(), description: description.trim() }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSending(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t send. Try again.')
    setTitle('')
    setDescription('')
    router.refresh()
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Share an idea" className="gap-4">
      <div className="flex flex-wrap gap-2 px-1">
        {VENUE_OPTIONS.map(v => (
          <button
            key={v}
            type="button"
            aria-pressed={venue === v}
            onClick={() => setVenue(v)}
            className={cn(
              'rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors',
              venue === v ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
            )}
          >
            {v === 'All' ? 'All venues' : v}
          </button>
        ))}
      </div>
      <Field label="Your idea" className="px-1">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="e.g. Water station behind the bar" />
      </Field>
      <Field label="Why would it help?" className="px-1">
        <TextArea value={description} onChange={e => setDescription(e.target.value)} rows={4} maxLength={2000} />
      </Field>
      {error && <p className="px-1 text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={send}
        disabled={sending}
        className="mx-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {sending ? 'Sending…' : 'Share idea'}
      </button>
    </Sheet>
  )
}

type Tab = 'top' | 'new' | 'done'

/** Figma: Ideas (65:606). Top / New / Done, thumbs-up voting, Share an idea. */
export function IdeasScreen({ ideas }: { ideas: IdeaRow[] }) {
  const [tab, setTab] = useState<Tab>('top')
  const [sharing, setSharing] = useState(false)

  const shown = useMemo(() => {
    if (tab === 'done') return ideas.filter(i => i.status === 'implemented')
    const open = ideas.filter(i => i.status !== 'implemented' && i.status !== 'rejected')
    return tab === 'new'
      ? [...open].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [...open].sort((a, b) => b.voteTotal - a.voteTotal)
  }, [ideas, tab])

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]">
        {(['top', 'new', 'done'] as const).map(t => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'flex-1 rounded-[9px] py-2 text-sm font-semibold capitalize transition-colors',
              tab === t ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted hover:text-gl-fg'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2.5 pt-1">
        {shown.length === 0 ? (
          <Surface className="px-4 py-5 text-[15px] text-gl-muted">
            {tab === 'done' ? 'Nothing finished yet.' : 'No ideas yet. Be the first.'}
          </Surface>
        ) : (
          shown.map(idea => <IdeaCard key={`${idea.id}-${idea.voteTotal}-${idea.userVote}`} idea={idea} />)
        )}
      </div>

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        <button
          type="button"
          onClick={() => setSharing(true)}
          className="w-full rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95"
        >
          Share an idea
        </button>
      </div>

      <ShareIdeaSheet open={sharing} onClose={() => setSharing(false)} />
    </div>
  )
}
