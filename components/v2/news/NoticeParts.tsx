'use client'

/* eslint-disable @next/next/no-img-element -- notice attachments come from Supabase storage */
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight, Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ago, plainText, ROLE_LABEL } from '@/lib/v2/format'
import { Avatar, Surface } from '@/components/v2/ui/primitives'
import type { HomeNotice } from '@/lib/v2/notices-data'

/** Splits a notice body on blank lines so it reads as paragraphs. */
export function NoticeBody({ content, className }: { content: string; className?: string }) {
  const parts = content.trim().split(/\n\s*\n/).filter(Boolean)
  return (
    <div className={cn('flex flex-col gap-3 text-[15px] leading-[22px] text-gl-muted', className)}>
      {parts.map((part, i) => (
        <p key={i} className="whitespace-pre-line">
          {part}
        </p>
      ))}
    </div>
  )
}

export function NoticeByline({ notice }: { notice: HomeNotice }) {
  if (!notice.author) return null
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={notice.author.name} className="size-7 text-[10px]" />
      <span suppressHydrationWarning className="truncate text-[13px] font-medium text-gl-muted">
        {[notice.author.name, notice.author.role ? ROLE_LABEL[notice.author.role] : null, ago(notice.createdAt)]
          .filter(Boolean)
          .join('  ·  ')}
      </span>
    </div>
  )
}

export function NoticeTags({ notice }: { notice: HomeNotice }) {
  return (
    <div className="flex items-center gap-2">
      {notice.pinned && (
        <span className="rounded-md bg-gl-amber/[0.16] px-2 py-[3px] text-[11px] font-semibold text-gl-amber">
          Pinned
        </span>
      )}
      <span className="text-xs font-medium text-gl-subtle">Notice</span>
    </div>
  )
}

/** POSTs the read receipt, then refreshes server data so counts and dots update. */
export function useMarkRead(notice: HomeNotice) {
  const router = useRouter()
  const [read, setRead] = useState(notice.read)
  const [error, setError] = useState(false)
  const [pending, startTransition] = useTransition()

  async function markRead() {
    if (read) return true
    setError(false)
    const res = await fetch(`/api/notices/${notice.id}/read`, { method: 'POST' }).catch(() => null)
    if (!res?.ok) {
      setError(true)
      return false
    }
    setRead(true)
    startTransition(() => router.refresh())
    return true
  }

  return { read, error, pending, markRead }
}

/**
 * Figma: featured notice card (62:388). `full` shows the whole body and attachment
 * (News screen); otherwise a four-line preview (Home).
 */
export function FeaturedNotice({
  notice,
  full = false,
  canEdit = false,
  onImage,
}: {
  notice: HomeNotice
  full?: boolean
  canEdit?: boolean
  onImage?: (url: string) => void
}) {
  const { read, error, pending, markRead } = useMarkRead(notice)
  const image = notice.attachments?.[0]

  return (
    <Surface className="flex flex-col gap-3 rounded-[20px] p-4">
      <div className="flex items-center justify-between gap-2">
        <NoticeTags notice={notice} />
        {canEdit && (
          <Link
            href={`/notices/edit/${notice.id}`}
            className="flex items-center gap-1 text-xs font-semibold text-gl-muted hover:text-gl-fg"
          >
            <Pencil className="size-3.5" />
            Edit
          </Link>
        )}
      </div>
      <h3 className="text-xl font-bold tracking-[-0.02em] text-gl-fg">{notice.title}</h3>
      {full ? (
        <NoticeBody content={notice.content} />
      ) : (
        <p className="line-clamp-4 text-[15px] leading-[22px] text-gl-muted">{plainText(notice.content)}</p>
      )}
      {full && image && (
        <button
          type="button"
          onClick={() => onImage?.(image)}
          className="overflow-hidden rounded-[14px] border border-gl-hairline"
        >
          <img src={image} alt="" className="max-h-[320px] w-full object-cover" />
        </button>
      )}
      <NoticeByline notice={notice} />
      {read ? (
        !full && (
          <Link
            href={`/notices?notice=${notice.id}`}
            className="flex items-center justify-center rounded-[14px] bg-gl-raised px-4 py-[11px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15"
          >
            Read more
          </Link>
        )
      ) : (
        <button
          type="button"
          onClick={markRead}
          disabled={pending}
          className="flex items-center justify-center rounded-[14px] bg-gl-raised px-4 py-[11px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15 disabled:opacity-60"
        >
          Mark as read
        </button>
      )}
      {error && <p className="text-[13px] text-gl-red">Couldn&apos;t mark that as read. Try again.</p>}
    </Surface>
  )
}

/** Figma: "Earlier" rows (62:403). Yellow dot and white title while unread. */
export function NoticeRows({ notices, className }: { notices: HomeNotice[]; className?: string }) {
  return (
    <ul className={cn('divide-y divide-gl-hairline', className)}>
      {notices.map(n => (
        <li key={n.id}>
          <Link href={`/notices?notice=${n.id}`} scroll={false} className="group flex items-center gap-3 py-3.5">
            <span
              aria-label={n.read ? undefined : 'Unread'}
              className={cn('size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-gl-yellow')}
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span
                className={cn(
                  'truncate text-[15px] font-semibold tracking-[-0.01em] group-hover:text-gl-fg',
                  n.read ? 'text-gl-muted' : 'text-gl-fg'
                )}
              >
                {n.title}
              </span>
              <span suppressHydrationWarning className="truncate text-[13px] text-gl-subtle">
                {[n.author?.name, n.pinned ? 'Pinned' : null, ago(n.createdAt)].filter(Boolean).join('  ·  ')}
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-gl-subtle" strokeWidth={2.2} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
