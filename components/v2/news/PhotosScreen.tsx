'use client'

/* eslint-disable @next/next/no-img-element -- photos come from Supabase storage */
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ChevronLeft, ChevronRight, Image as ImageIcon, Trash2, Upload, X } from 'lucide-react'
import { Surface } from '@/components/v2/ui/primitives'
import { Sheet } from '@/components/v2/ui/Sheet'
import type { Album } from '@/lib/v2/photos-data'

/** Figma: Photos album tile (70:972). Cover photo with a second card peeking out behind it. */
function AlbumTile({ album }: { album: Album }) {
  const [cover, behind] = album.photos
  return (
    <Link href={`/photo-album?album=${encodeURIComponent(album.key)}`} scroll={false} className="group flex flex-col gap-2">
      <span className="relative block aspect-square w-full">
        <span className="absolute right-0 top-0 h-[89.6%] w-[89.6%] overflow-hidden rounded-[18px] bg-gl-raised opacity-60">
          {(behind ?? cover) && <img src={(behind ?? cover).imageUrl} alt="" className="size-full object-cover" />}
        </span>
        <span className="absolute bottom-0 left-0 h-[95.4%] w-[95.4%] overflow-hidden rounded-[18px] border-[3px] border-gl-ink bg-gl-surface transition-transform group-hover:-translate-y-0.5">
          <img src={cover.imageUrl} alt="" className="size-full object-cover" loading="lazy" />
          <ImageIcon className="absolute bottom-3 left-3 size-[22px] text-white drop-shadow" />
        </span>
      </span>
      <span className="truncate text-sm font-semibold tracking-[-0.01em] text-gl-fg">{album.name}</span>
      <span className="-mt-1.5 text-xs text-gl-muted">
        {album.photos.length} {album.photos.length === 1 ? 'photo' : 'photos'}
      </span>
    </Link>
  )
}

function Lightbox({
  album,
  index,
  canDelete,
  onIndex,
  onClose,
  onDeleted,
}: {
  album: Album
  index: number
  canDelete: boolean
  onIndex: (i: number) => void
  onClose: () => void
  onDeleted: () => void
}) {
  const photo = album.photos[index]
  const [deleting, setDeleting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState(false)

  async function remove() {
    setDeleting(true)
    setError(false)
    const res = await fetch(`/api/photo-album?id=${photo.id}`, { method: 'DELETE' }).catch(() => null)
    setDeleting(false)
    setConfirming(false)
    if (!res?.ok) return setError(true)
    onDeleted()
  }

  const step = (d: number) => onIndex((index + d + album.photos.length) % album.photos.length)

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/95">
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(env(safe-area-inset-top),16px)]">
        <span className="text-sm font-medium text-gl-muted">
          {index + 1} of {album.photos.length}
        </span>
        <div className="flex items-center gap-2">
          {canDelete &&
            (confirming ? (
              <button
                type="button"
                onClick={remove}
                disabled={deleting}
                className="rounded-full bg-gl-red px-3 py-2 text-[13px] font-semibold text-white disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete photo'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                aria-label="Delete photo"
                className="flex size-9 items-center justify-center rounded-full bg-gl-raised text-gl-fg"
              >
                <Trash2 className="size-[18px]" />
              </button>
            ))}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-9 items-center justify-center rounded-full bg-gl-raised text-gl-fg"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>
      {error && <p className="px-4 text-[13px] text-gl-red">Couldn&apos;t delete that photo. Try again.</p>}
      <div className="relative flex flex-1 items-center justify-center p-4">
        <img src={photo.imageUrl} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        {album.photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="absolute left-3 flex size-10 items-center justify-center rounded-full bg-black/50 text-white"
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="absolute right-3 flex size-10 items-center justify-center rounded-full bg-black/50 text-white"
            >
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function UploadSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const [album, setAlbum] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  function pick(list: FileList | null) {
    const chosen = Array.from(list ?? [])
    const bad = chosen.filter(f => !f.type.startsWith('image/') || f.size > 10 * 1024 * 1024)
    setFiles(chosen.filter(f => !bad.includes(f)))
    setError(bad.length ? `${bad.length} file${bad.length > 1 ? 's' : ''} skipped: images up to 10MB only.` : null)
  }

  async function upload() {
    setError(null)
    setProgress({ done: 0, total: files.length })
    for (let i = 0; i < files.length; i++) {
      const form = new FormData()
      form.append('file', files[i])
      if (album.trim()) form.append('album', album.trim())
      const res = await fetch('/api/photo-album/upload', { method: 'POST', body: form }).catch(() => null)
      if (!res?.ok) {
        setError(`Stopped at ${files[i].name}. ${i} of ${files.length} uploaded.`)
        setProgress(null)
        router.refresh()
        return
      }
      setProgress({ done: i + 1, total: files.length })
    }
    setFiles([])
    setAlbum('')
    setProgress(null)
    router.refresh()
    onClose()
  }

  const busy = progress != null

  return (
    <Sheet open={open} onClose={busy ? () => {} : onClose} title="Add photos" className="gap-4">
      <label className="flex flex-col gap-1.5 px-1">
        <span className="text-[13px] font-medium text-gl-muted">Album</span>
        <input
          value={album}
          onChange={e => setAlbum(e.target.value)}
          maxLength={80}
          placeholder="e.g. Quiz night"
          className="rounded-[14px] border border-gl-hairline bg-gl-surface px-4 py-3 text-base text-gl-fg placeholder:text-gl-subtle focus:border-white/25 focus:outline-none"
        />
        <span className="text-xs text-gl-subtle">Leave blank to file them under today&apos;s date.</span>
      </label>
      <label className="mx-1 flex cursor-pointer flex-col items-center gap-2 rounded-[18px] border border-dashed border-white/15 bg-gl-surface px-4 py-6 text-center transition-colors hover:border-white/30">
        <Upload className="size-6 text-gl-muted" />
        <span className="text-[15px] font-semibold text-gl-fg">
          {files.length ? `${files.length} photo${files.length > 1 ? 's' : ''} selected` : 'Choose photos'}
        </span>
        <span className="text-xs text-gl-subtle">Images up to 10MB each</span>
        <input type="file" accept="image/*" multiple className="sr-only" onChange={e => pick(e.target.files)} disabled={busy} />
      </label>
      {error && <p className="px-1 text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={upload}
        disabled={!files.length || busy}
        className="mx-1 rounded-[14px] bg-gl-yellow px-4 py-[13px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-50"
      >
        {busy ? `Uploading ${progress.done} of ${progress.total}…` : 'Upload'}
      </button>
    </Sheet>
  )
}

export function AddPhotosButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
      >
        <Upload className="size-4" />
        Add photos
      </button>
      <UploadSheet open={open} onClose={() => setOpen(false)} />
    </>
  )
}

/** Figma: News · Photos (70:942). Album grid; an album opens as a photo grid with a lightbox. */
export function PhotosScreen({ albums, canDelete }: { albums: Album[]; canDelete: boolean }) {
  const router = useRouter()
  const params = useSearchParams()
  const album = albums.find(a => a.key === params.get('album')) ?? null
  const [index, setIndex] = useState<number | null>(null)
  const closeLightbox = useCallback(() => setIndex(null), [])

  if (albums.length === 0) {
    return <Surface className="px-4 py-6 text-[15px] text-gl-muted">No photos yet.</Surface>
  }

  if (!album) {
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-[18px] sm:grid-cols-3">
        {albums.map(a => (
          <AlbumTile key={a.key} album={a} />
        ))}
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Link
          href="/photo-album"
          scroll={false}
          aria-label="All albums"
          className="flex size-8 items-center justify-center rounded-full bg-gl-raised text-gl-fg"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold tracking-[-0.02em] text-gl-fg">{album.name}</h2>
          <p className="text-xs text-gl-muted">{album.photos.length} photos</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {album.photos.map((photo, i) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setIndex(i)}
            className="aspect-square overflow-hidden rounded-xl bg-gl-surface"
          >
            <img src={photo.imageUrl} alt="" loading="lazy" className="size-full object-cover transition-transform hover:scale-105" />
          </button>
        ))}
      </div>
      {index != null && album.photos[index] && (
        <Lightbox
          album={album}
          index={index}
          canDelete={canDelete}
          onIndex={setIndex}
          onClose={closeLightbox}
          onDeleted={() => {
            setIndex(null)
            router.refresh()
          }}
        />
      )}
    </section>
  )
}
