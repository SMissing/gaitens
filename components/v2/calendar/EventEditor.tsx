'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers from Figma */
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Image as ImageIcon, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { venueFromText } from '@/lib/v2/venues'
import type { UpcomingEvent } from '@/types/database'
import { Field, TextArea, TextInput, ToggleRow } from '@/components/v2/ui/form'
import { EventPoster, VENUES, posterWord } from './EventArt'

type Editable = Pick<
  UpcomingEvent,
  'id' | 'title' | 'description' | 'eventDate' | 'eventTime' | 'location' | 'imageUrl' | 'imagePath' | 'rsvpEnabled'
>

/** Figma: Manage · Add event (73:1234). Also used to edit an event. */
export function EventEditor({ event }: { event?: Editable }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(event?.title ?? '')
  const [description, setDescription] = useState(event?.description ?? '')
  const [eventDate, setEventDate] = useState(event?.eventDate ?? '')
  const [eventTime, setEventTime] = useState(event?.eventTime?.slice(0, 5) ?? '')
  const [location, setLocation] = useState(event?.location ?? '')
  const [image, setImage] = useState<{ url: string; path: string } | null>(
    event?.imageUrl ? { url: event.imageUrl, path: event.imagePath ?? '' } : null
  )
  const [rsvpEnabled, setRsvpEnabled] = useState(event?.rsvpEnabled ?? false)
  const [busy, setBusy] = useState<'upload' | 'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const venue = venueFromText(location)

  async function uploadPoster(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      setError('Posters must be an image under 10MB.')
      return
    }
    setBusy('upload')
    setError(null)
    const form = new FormData()
    form.append('file', file)
    const res = await fetch('/api/upcoming-events/upload', { method: 'POST', body: form }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok || !data?.url) {
      setError(data?.error ?? 'The poster didn’t upload. Try again.')
      return
    }
    setImage({ url: data.url, path: data.path })
  }

  async function save() {
    if (!title.trim()) return setError('Give the event a title.')
    if (!eventDate) return setError('Pick a date.')
    setBusy('save')
    setError(null)
    const res = await fetch(event ? `/api/upcoming-events/${event.id}` : '/api/upcoming-events', {
      method: event ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        description: description.trim() || null,
        eventDate,
        eventTime: eventTime || null,
        location: location.trim() || null,
        imageUrl: image?.url ?? null,
        imagePath: image?.path || null,
        rsvpEnabled,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    if (!res?.ok) {
      setBusy(null)
      setError(data?.error ?? 'That didn’t save. Try again.')
      return
    }
    const id = event?.id ?? data?.event?.id
    router.push(id ? `/upcoming-events/${id}` : '/upcoming-events')
    router.refresh()
  }

  async function remove() {
    if (!event) return
    setBusy('delete')
    setError(null)
    const res = await fetch(`/api/upcoming-events/${event.id}`, { method: 'DELETE' }).catch(() => null)
    if (!res?.ok) {
      setBusy(null)
      setConfirmDelete(false)
      setError('That didn’t delete. Try again.')
      return
    }
    router.push('/upcoming-events')
    router.refresh()
  }

  const preview = { id: event?.id ?? 'new', location, imageUrl: image?.url ?? null }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <EventPoster event={preview} className="h-[120px] w-24 shrink-0 rounded-[14px]" glowClassName="left-[40%] top-[-24%] w-[80%]">
          {!image && title && (
            <span className="absolute bottom-2 left-2.5 font-display text-[26px] font-black leading-none text-white">
              {posterWord(title).slice(0, 5)}
            </span>
          )}
        </EventPoster>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <span className="text-sm font-semibold text-gl-fg">Poster</span>
          <span className="text-[13px] text-gl-muted">Shows on the calendar and in Home. Without one, the venue colours are used.</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy != null}
              className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-[7px] text-[13px] font-semibold text-gl-fg transition-colors hover:bg-white/15 disabled:opacity-60"
            >
              <ImageIcon className="size-[15px]" />
              {busy === 'upload' ? 'Uploading…' : image ? 'Change' : 'Add poster'}
            </button>
            {image && (
              <button
                type="button"
                onClick={() => setImage(null)}
                className="rounded-full px-3 py-[7px] text-[13px] font-semibold text-gl-muted hover:text-gl-fg"
              >
                Remove
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={e => uploadPoster(e.target.files?.[0])} />
        </div>
      </div>

      <Field label="Title">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="e.g. Staff Halloween" />
      </Field>

      <div className="flex gap-2.5">
        <Field label="Date" className="flex-1">
          <TextInput type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} />
        </Field>
        <Field label="Time" className="flex-1">
          <TextInput type="time" value={eventTime} onChange={e => setEventTime(e.target.value)} />
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Where</span>
        <div className="flex flex-wrap gap-2">
          {VENUES.map(v => {
            const on = venue === v.key
            return (
              <button
                key={v.key}
                type="button"
                onClick={() => setLocation(v.name)}
                aria-pressed={on}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors',
                  on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg hover:bg-gl-raised'
                )}
              >
                <img src={v.sticker} alt="" width={16} height={16} className="size-4 max-w-none" />
                {v.name}
              </button>
            )
          })}
        </div>
        <TextInput
          value={location}
          onChange={e => setLocation(e.target.value)}
          maxLength={200}
          placeholder="Or type somewhere else"
          aria-label="Location"
        />
      </div>

      <Field label="Details">
        <TextArea
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Dress code, drinks, how to get home…"
        />
      </Field>

      <ToggleRow
        title="Ask staff to say if they are going"
        hint="Adds a Going button and a headcount. Use it for staff events, not working ones."
        checked={rsvpEnabled}
        onChange={setRsvpEnabled}
      />

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 flex gap-2.5 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        {event &&
          (confirmDelete ? (
            <button
              type="button"
              onClick={remove}
              disabled={busy != null}
              className="flex-1 rounded-[14px] bg-gl-red px-4 py-[15px] text-base font-semibold text-white disabled:opacity-60"
            >
              {busy === 'delete' ? 'Deleting…' : 'Delete event'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete event"
              className="flex items-center justify-center rounded-[14px] bg-gl-raised px-4 py-[15px] text-gl-fg transition-colors hover:bg-white/15"
            >
              <Trash2 className="size-5" />
            </button>
          ))}
        {!confirmDelete && (
          <button
            type="button"
            onClick={save}
            disabled={busy != null}
            className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
          >
            {busy === 'save' ? 'Saving…' : event ? 'Save changes' : 'Add event'}
          </button>
        )}
      </div>
    </div>
  )
}
