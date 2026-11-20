/* eslint-disable @next/next/no-img-element -- event posters come from Supabase storage; stickers from Figma */
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { coverFor } from '@/lib/v2/covers'
import { venueFromText, type Venue } from '@/lib/v2/venues'
import type { UpcomingEvent } from '@/types/database'

/** Venue gradients and glows (Figma: Events thumbnails 96:1916, 96:1925, 96:1935). */
const VENUE_ART: Record<Venue, { gradient: string; glow: string; sticker: string; name: string }> = {
  spirits: { gradient: 'linear-gradient(135deg, #0A0A0A 0%, #00AEEF 100%)', glow: '#EC008C', sticker: '/v2/sticker-spirits.png', name: 'Spirits' },
  garrison: { gradient: 'linear-gradient(135deg, #185D63 0%, #1ED1EA 100%)', glow: '#8DFFD9', sticker: '/v2/sticker-garrison.png', name: 'Garrison' },
  bassment: { gradient: 'linear-gradient(135deg, #12001F 0%, #8B3DFF 100%)', glow: '#CC3ED0', sticker: '/v2/sticker-bassment.png', name: 'Bassment' },
}

export const VENUES = (Object.keys(VENUE_ART) as Venue[]).map(key => ({ key, ...VENUE_ART[key] }))

export function eventArt(event: Pick<UpcomingEvent, 'id' | 'location'>) {
  const venue = venueFromText(event.location)
  return venue ? VENUE_ART[venue] : { ...coverFor(event.id), sticker: null, name: null }
}

/** First word of the title, the way the Figma thumbnails use it ("QUIZ", "BOO"). */
export function posterWord(title: string) {
  return (title.trim().split(/\s+/)[0] ?? '').toUpperCase()
}

/** Poster panel: the uploaded image if there is one, otherwise venue gradient + glow. */
export function EventPoster({
  event,
  className,
  glowClassName = 'right-[-30%] top-[-30%] w-[80%]',
  children,
}: {
  event: Pick<UpcomingEvent, 'id' | 'location' | 'imageUrl'>
  className?: string
  glowClassName?: string
  children?: ReactNode
}) {
  const art = eventArt(event)
  return (
    <div className={cn('relative overflow-hidden', className)} style={{ backgroundImage: art.gradient }}>
      {event.imageUrl ? (
        <>
          <img src={event.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        </>
      ) : (
        <span
          aria-hidden
          className={cn('absolute aspect-square rounded-full opacity-50 blur-[30px]', glowClassName)}
          style={{ backgroundColor: art.glow }}
        />
      )}
      {children}
    </div>
  )
}

/** Small round venue sticker (Figma: 28px stickers on the event thumbnails). */
export function VenueSticker({ location, className }: { location: string | null; className?: string }) {
  const art = eventArt({ id: '', location })
  if (!art.sticker) return null
  return <img src={art.sticker} alt={art.name ?? ''} width={36} height={36} className={cn('max-w-none', className)} />
}
