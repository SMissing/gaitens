'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Field, TextArea, TextInput } from '@/components/v2/ui/form'
import { CoverArt } from '@/components/v2/ui/CoverArt'
import type { BlogPost } from '@/types/database'

const AUDIENCES = [
  { key: 'visibleToStaff', label: 'Staff' },
  { key: 'visibleToManager', label: 'Managers' },
  { key: 'visibleToAdmin', label: 'Admins' },
] as const

type AudienceKey = (typeof AUDIENCES)[number]['key']

/**
 * Figma: Manage · New post (75:1169). Posts are plain text (paragraphs on blank lines), so the
 * design's formatting bar is left out; the cover is generated from the post like everywhere else.
 */
export function BlogEditor({ post }: { post?: BlogPost }) {
  const router = useRouter()
  const [title, setTitle] = useState(post?.title ?? '')
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '')
  const [body, setBody] = useState(post?.body ?? '')
  const [audience, setAudience] = useState<Record<AudienceKey, boolean>>({
    visibleToStaff: post?.visibleToStaff ?? true,
    visibleToManager: post?.visibleToManager ?? true,
    visibleToAdmin: post?.visibleToAdmin ?? true,
  })
  const [busy, setBusy] = useState<'draft' | 'publish' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(published: boolean) {
    if (!title.trim() || !body.trim()) return setError('Add a title and the post itself.')
    if (!Object.values(audience).some(Boolean)) return setError('Pick at least one group who can read it.')
    setBusy(published ? 'publish' : 'draft')
    setError(null)
    const res = await fetch(post ? `/api/blog/${post.id}` : '/api/blog', {
      method: post ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim(), excerpt: excerpt.trim() || null, body: body.trim(), published, ...audience }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    const slug = data?.post?.slug ?? post?.slug
    router.push(published && slug ? `/blog/${slug}` : '/admin/blog')
    router.refresh()
  }

  async function remove() {
    if (!post) return
    setBusy('delete')
    const res = await fetch(`/api/blog/${post.id}`, { method: 'DELETE' }).catch(() => null)
    setBusy(null)
    if (!res?.ok) {
      setConfirmDelete(false)
      return setError('That didn’t delete. Try again.')
    }
    router.push('/admin/blog')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <CoverArt seed={post?.slug ?? (title || 'new')} className="h-[150px] rounded-[20px]">
        <p className="absolute inset-x-4 bottom-4 line-clamp-2 font-display text-[28px] font-black uppercase leading-[28px] text-white">
          {title || 'Your title'}
        </p>
      </CoverArt>

      <Field label="Title">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={300} />
      </Field>
      <Field label="Summary" hint="Shows under the title in the blog list.">
        <TextInput value={excerpt} onChange={e => setExcerpt(e.target.value)} maxLength={500} />
      </Field>
      <Field label="Post" hint="Leave a blank line between paragraphs. The first paragraph is shown bigger.">
        <TextArea value={body} onChange={e => setBody(e.target.value)} rows={12} maxLength={100_000} />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Who can read it</span>
        <div className="flex flex-wrap gap-2">
          {AUDIENCES.map(a => {
            const on = audience[a.key]
            return (
              <button
                key={a.key}
                type="button"
                aria-pressed={on}
                onClick={() => setAudience(v => ({ ...v, [a.key]: !v[a.key] }))}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold',
                  on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
                )}
              >
                {on && <Check className="size-4" strokeWidth={3} />}
                {a.label}
              </button>
            )
          })}
        </div>
      </div>

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 flex gap-2.5 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        {post && !confirmDelete && (
          <button type="button" onClick={() => setConfirmDelete(true)} aria-label="Delete post" className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-gl-fg">
            <Trash2 className="size-5" />
          </button>
        )}
        {confirmDelete ? (
          <button type="button" onClick={remove} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-red px-4 py-[15px] text-base font-semibold text-white disabled:opacity-60">
            {busy === 'delete' ? 'Deleting…' : 'Delete post'}
          </button>
        ) : (
          <>
            <button type="button" onClick={() => save(false)} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-raised px-4 py-[15px] text-base font-semibold text-gl-fg disabled:opacity-60">
              {busy === 'draft' ? 'Saving…' : post?.published ? 'Unpublish' : 'Save draft'}
            </button>
            <button type="button" onClick={() => save(true)} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
              {busy === 'publish' ? 'Publishing…' : post?.published ? 'Update' : 'Publish'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
