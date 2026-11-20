'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { HelpCircle, Lightbulb, Send, Wrench, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'
import { Field, TextArea, TextInput } from '@/components/v2/ui/form'
import type { AppFeedback, AppFeedbackAdminStatus, AppFeedbackCategory } from '@/types/database'

const CATEGORIES: { key: AppFeedbackCategory; label: string; icon: LucideIcon }[] = [
  { key: 'issue', label: 'Bug', icon: Wrench },
  { key: 'feature', label: 'Idea', icon: Lightbulb },
  { key: 'question', label: 'Question', icon: HelpCircle },
]

const STATUS: Record<AppFeedbackAdminStatus, { label: string; className: string }> = {
  open: { label: 'Reviewing', className: 'bg-gl-raised text-gl-muted' },
  working_on_it: { label: 'Planned', className: 'bg-gl-learn/[0.16] text-gl-learn' },
  completed: { label: 'Fixed', className: 'bg-gl-green/[0.14] text-gl-green' },
  denied: { label: 'Not planned', className: 'bg-gl-raised text-gl-subtle' },
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function FeedbackDetail({ item, canReply, onDone }: { item: AppFeedback; canReply: boolean; onDone: () => void }) {
  const router = useRouter()
  const [status, setStatus] = useState<AppFeedbackAdminStatus>(item.adminStatus)
  const [comment, setComment] = useState(item.adminComment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  async function save() {
    setSaving(true)
    setError(false)
    const res = await fetch(`/api/app-feedback/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminStatus: status, adminComment: comment.trim() || null }),
    }).catch(() => null)
    setSaving(false)
    if (!res?.ok) return setError(true)
    router.refresh()
    onDone()
  }

  const category = CATEGORIES.find(c => c.key === item.category)
  return (
    <div className="flex flex-col gap-3 px-1">
      <h2 id="feedback-title" className="text-xl font-bold tracking-[-0.02em] text-gl-fg">
        {item.title}
      </h2>
      <p className="text-[13px] text-gl-muted">
        {[category?.label, item.submitterName, shortDate(item.createdAt)].filter(Boolean).join('  ·  ')}
      </p>
      <p className="whitespace-pre-line text-[15px] leading-[22px] text-gl-muted">{item.description}</p>
      {!canReply && item.adminComment && (
        <div className="rounded-[14px] border border-gl-hairline bg-gl-surface p-3.5">
          <p className="pb-1 text-xs font-semibold text-gl-subtle">Reply from IT</p>
          <p className="text-sm text-gl-fg">{item.adminComment}</p>
        </div>
      )}
      {canReply && (
        <>
          <div className="flex flex-wrap gap-2 pt-2">
            {(Object.keys(STATUS) as AppFeedbackAdminStatus[]).map(s => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[13px] font-semibold',
                  status === s ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
                )}
              >
                {STATUS[s].label}
              </button>
            ))}
          </div>
          <TextArea value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="Reply (optional)" aria-label="Reply" />
          {error && <p className="text-[13px] text-gl-red">That didn&apos;t save. Try again.</p>}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-[14px] bg-gl-yellow px-4 py-[13px] text-base font-semibold text-gl-ink disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      )}
    </div>
  )
}

/** Figma: App feedback (71:804). Bug / Idea / Question, a short form, then the feedback list. */
export function AppFeedbackScreen({
  items,
  userId,
  canReply,
}: {
  items: AppFeedback[]
  userId: string
  canReply: boolean
}) {
  const router = useRouter()
  const [category, setCategory] = useState<AppFeedbackCategory>('feature')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scope, setScope] = useState<'mine' | 'all'>(canReply ? 'all' : 'mine')
  const [openId, setOpenId] = useState<string | null>(null)

  async function send() {
    if (!title.trim() || !description.trim()) return setError('Add a title and a few words about it.')
    setSending(true)
    setError(null)
    const res = await fetch('/api/app-feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, title: title.trim(), description: description.trim() }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSending(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t send. Try again.')
    setTitle('')
    setDescription('')
    setScope('mine')
    router.refresh()
  }

  const list = scope === 'mine' ? items.filter(i => i.userId === userId) : items
  const open = items.find(i => i.id === openId) ?? null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {CATEGORIES.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-pressed={category === key}
            onClick={() => setCategory(key)}
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors',
              category === key ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <Surface className="flex flex-col gap-2 rounded-[20px] p-4">
        <TextInput
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={200}
          placeholder={category === 'issue' ? 'What’s broken?' : category === 'feature' ? 'What would help?' : 'What do you want to know?'}
          aria-label="Title"
          className="border-0 bg-transparent p-0 text-base font-semibold focus:border-0"
        />
        <TextArea
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Tell us a bit more"
          aria-label="Details"
          className="border-0 bg-transparent p-0 focus:border-0"
        />
        <span className="self-end text-xs text-gl-subtle">{description.length} / 2000</span>
      </Surface>
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={send}
        disabled={sending}
        className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        <Send className="size-[18px]" />
        {sending ? 'Sending…' : 'Send feedback'}
      </button>

      <section className="pt-3">
        <div className="flex items-center justify-between pb-2.5">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">
            {scope === 'mine' ? 'Your feedback' : 'All feedback'}
          </h2>
          <button
            type="button"
            onClick={() => setScope(s => (s === 'mine' ? 'all' : 'mine'))}
            className="text-sm font-medium text-gl-muted hover:text-gl-fg"
          >
            {scope === 'mine' ? 'Everyone’s' : 'Just mine'}
          </button>
        </div>
        {list.length === 0 ? (
          <Surface className="px-4 py-5 text-[15px] text-gl-muted">Nothing here yet.</Surface>
        ) : (
          <Surface>
            <ul className="divide-y divide-gl-hairline">
              {list.map(item => (
                <li key={item.id}>
                  <button type="button" onClick={() => setOpenId(item.id)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-semibold text-gl-fg">{item.title}</span>
                      <span className="truncate text-[13px] text-gl-subtle">
                        {[CATEGORIES.find(c => c.key === item.category)?.label, scope === 'all' ? item.submitterName : null, shortDate(item.createdAt)]
                          .filter(Boolean)
                          .join('  ·  ')}
                      </span>
                    </span>
                    <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold', STATUS[item.adminStatus].className)}>
                      {STATUS[item.adminStatus].label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Surface>
        )}
      </section>

      <Sheet open={open != null} onClose={() => setOpenId(null)} labelledBy="feedback-title" header={<span />}>
        {open && <FeedbackDetail key={open.id} item={open} canReply={canReply} onDone={() => setOpenId(null)} />}
      </Sheet>
    </div>
  )
}
