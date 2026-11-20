'use client'

/* eslint-disable @next/next/no-img-element -- notice images from Supabase storage */
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Image as ImageIcon, Trash2, X } from 'lucide-react'
import { Field, TextArea, TextInput, ToggleRow } from '@/components/v2/ui/form'
import type { Notice } from '@/types/database'

/** Figma: Manage · New notice (66:843). Also edits a notice (admins, as the API requires). */
export function NoticeEditor({ notice }: { notice?: Notice }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(notice?.title ?? '')
  const [content, setContent] = useState(notice?.content ?? '')
  const [pinned, setPinned] = useState(notice?.pinned ?? false)
  const [expires, setExpires] = useState(notice?.expiresAt ? notice.expiresAt.slice(0, 10) : '')
  const [image, setImage] = useState<string | null>(notice?.attachments?.[0] ?? null)
  const [busy, setBusy] = useState<'upload' | 'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function upload(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) return setError('Images must be under 10MB.')
    setBusy('upload')
    setError(null)
    const form = new FormData()
    form.append('file', file)
    const res = await fetch('/api/notices/upload', { method: 'POST', body: form }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok || !data?.url) return setError(data?.error ?? 'The image didn’t upload.')
    setImage(data.url)
  }

  async function save() {
    if (!title.trim() || !content.trim()) return setError('Add a title and a message.')
    setBusy('save')
    setError(null)
    const res = await fetch(notice ? `/api/notices/${notice.id}` : '/api/notices', {
      method: notice ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        content: content.trim(),
        pinned,
        // End of the chosen day, so "expires on Friday" includes Friday
        expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
        attachments: image ? [image] : null,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.push('/notices')
    router.refresh()
  }

  async function remove() {
    if (!notice) return
    setBusy('delete')
    const res = await fetch(`/api/notices/${notice.id}`, { method: 'DELETE' }).catch(() => null)
    setBusy(null)
    if (!res?.ok) {
      setConfirmDelete(false)
      return setError('That didn’t delete. Try again.')
    }
    router.push('/notices')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Title">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="e.g. New card machine process" />
      </Field>
      <Field label="Message" hint="Leave a blank line between paragraphs.">
        <TextArea value={content} onChange={e => setContent(e.target.value)} rows={6} placeholder="What does everyone need to know?" />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Image</span>
        {image ? (
          <span className="relative block overflow-hidden rounded-[14px] border border-gl-hairline">
            <img src={image} alt="" className="max-h-[240px] w-full object-cover" />
            <button type="button" onClick={() => setImage(null)} aria-label="Remove image" className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/60 text-white">
              <X className="size-4" />
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy != null}
            className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-white/20 px-4 py-4 text-sm font-semibold text-gl-muted disabled:opacity-60"
          >
            <ImageIcon className="size-5" />
            {busy === 'upload' ? 'Uploading…' : 'Add an image (optional)'}
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={e => upload(e.target.files?.[0])} />
      </div>

      <ToggleRow title="Pin to the top" hint="Stays first in News until you unpin it." checked={pinned} onChange={setPinned} />
      <Field label="Take it down on" hint="Optional. It disappears after this day.">
        <TextInput type="date" value={expires} onChange={e => setExpires(e.target.value)} />
      </Field>

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 flex gap-2.5 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        {notice &&
          (confirmDelete ? (
            <button type="button" onClick={remove} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-red px-4 py-[15px] text-base font-semibold text-white disabled:opacity-60">
              {busy === 'delete' ? 'Deleting…' : 'Delete notice'}
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} aria-label="Delete notice" className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-gl-fg">
              <Trash2 className="size-5" />
            </button>
          ))}
        {!confirmDelete && (
          <button type="button" onClick={save} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
            {busy === 'save' ? 'Saving…' : notice ? 'Save changes' : 'Post notice'}
          </button>
        )}
      </div>
    </div>
  )
}
