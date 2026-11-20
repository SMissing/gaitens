'use client'

/* eslint-disable @next/next/no-img-element -- notice attachments come from Supabase storage */
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Pencil, X } from 'lucide-react'
import { Surface } from '@/components/v2/ui/primitives'
import { Sheet } from '@/components/v2/ui/Sheet'
import type { HomeNotice } from '@/lib/v2/notices-data'
import { FeaturedNotice, NoticeBody, NoticeByline, NoticeRows, NoticeTags, useMarkRead } from './NoticeParts'

function NoticeDetail({
  notice,
  canEdit,
  onImage,
}: {
  notice: HomeNotice
  canEdit: boolean
  onImage: (url: string) => void
}) {
  const { markRead } = useMarkRead(notice)
  const image = notice.attachments?.[0]

  // Opening a notice counts as reading it
  useEffect(() => {
    if (!notice.read) markRead()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opened notice
  }, [notice.id])

  return (
    <div className="flex flex-col gap-4 px-1">
      <h2 id="notice-title" className="text-2xl font-bold tracking-[-0.02em] text-gl-fg">
        {notice.title}
      </h2>
      <NoticeByline notice={notice} />
      <NoticeBody content={notice.content} />
      {image && (
        <button
          type="button"
          onClick={() => onImage(image)}
          className="overflow-hidden rounded-[14px] border border-gl-hairline"
        >
          <img src={image} alt="" className="max-h-[360px] w-full object-cover" />
        </button>
      )}
      {canEdit && (
        <Link
          href={`/notices/edit/${notice.id}`}
          className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-raised px-4 py-[11px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15"
        >
          <Pencil className="size-4" />
          Edit notice
        </Link>
      )}
    </div>
  )
}

/** Figma: News · Notices (62:364). Featured notice, then the rest under "Earlier". */
export function NoticesScreen({ notices, canEdit }: { notices: HomeNotice[]; canEdit: boolean }) {
  const router = useRouter()
  const params = useSearchParams()
  const openId = params.get('notice')
  const open = notices.find(n => n.id === openId) ?? null
  const [image, setImage] = useState<string | null>(null)

  const close = useCallback(() => router.replace('/notices', { scroll: false }), [router])

  if (notices.length === 0) {
    return <Surface className="px-4 py-6 text-[15px] text-gl-muted">No notices right now.</Surface>
  }

  const ordered = [...notices.filter(n => !n.read), ...notices.filter(n => n.read)]
  const [featured, ...rest] = ordered

  return (
    <>
      <FeaturedNotice key={featured.id} notice={featured} full canEdit={canEdit} onImage={setImage} />

      {rest.length > 0 && (
        <section className="px-1 pt-5">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">Earlier</h2>
          <NoticeRows notices={rest} />
        </section>
      )}

      <Sheet open={open != null} onClose={close} labelledBy="notice-title" header={open && <NoticeTags notice={open} />}>
        {open && <NoticeDetail key={open.id} notice={open} canEdit={canEdit} onImage={setImage} />}
      </Sheet>

      {image && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4" onClick={() => setImage(null)}>
          <button
            type="button"
            aria-label="Close image"
            className="absolute right-4 top-[max(env(safe-area-inset-top),16px)] flex size-9 items-center justify-center rounded-full bg-gl-raised text-gl-fg"
          >
            <X className="size-5" />
          </button>
          <img src={image} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        </div>
      )}
    </>
  )
}
