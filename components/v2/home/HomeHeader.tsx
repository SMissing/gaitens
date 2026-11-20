/* eslint-disable @next/next/no-img-element -- venue stickers exported from Figma with their shadow padding */
import Link from 'next/link'
import { Bell } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Sticker images include their drop-shadow padding, so each sits in a box the size of the
 * sticker itself and the image overflows it by the Figma insets (dx, dy).
 */
const STICKERS = [
  { src: '/v2/sticker-garrison.png', alt: 'The Garrison', box: 58, img: 86, dx: 14, dy: 10, rotate: -6, pos: 'left-0 top-[35px]' },
  { src: '/v2/sticker-spirits.png', alt: 'Spirits Bar & Games', box: 52, img: 80, dx: 14, dy: 10, rotate: 12, pos: 'left-[50px] top-[19px]' },
  { src: '/v2/sticker-bassment.png', alt: 'Bassment', box: 46, img: 72, dx: 13, dy: 9, rotate: -8, pos: 'left-[95px] top-[42px]' },
] as const

export function VenueStickers({ className }: { className?: string }) {
  return (
    <div className={cn('relative h-[110px] w-[150px] shrink-0 lg:w-[200px] lg:scale-[1.2] lg:origin-left', className)}>
      {STICKERS.map(s => (
        <div
          key={s.src}
          className={cn('absolute', s.pos)}
          style={{ width: s.box, height: s.box, transform: `rotate(${s.rotate}deg)` }}
        >
          <img
            src={s.src}
            alt={s.alt}
            width={s.img}
            height={s.img}
            className="absolute max-w-none"
            style={{ left: -s.dx, top: -s.dy, width: s.img, height: s.img }}
          />
        </div>
      ))}
    </div>
  )
}

function BellLink({ unread, className }: { unread: boolean; className?: string }) {
  return (
    <Link
      href="/notices"
      aria-label={unread ? 'Notices, unread' : 'Notices'}
      className={cn('relative flex items-center justify-center text-gl-fg', className)}
    >
      <Bell className="size-6 lg:size-5" strokeWidth={2} />
      {unread && (
        <span className="absolute right-[7px] top-[7px] size-2 rounded-full border-2 border-gl-ink bg-gl-yellow lg:right-[11px] lg:top-[10px]" />
      )}
    </Link>
  )
}

/** Figma: Home header (phone 96:1725–96:1737, desktop 113:1814). */
export function HomeHeader({ unread }: { unread: boolean }) {
  const now = new Date()
  const date = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/London',
  })

  return (
    <header className="relative">
      {/* Brand row: phone only, the sidebar carries the brand on desktop */}
      <div className="flex items-center justify-between px-5 pb-1 pt-[max(env(safe-area-inset-top),16px)] lg:hidden">
        <p className="flex items-center gap-[3px] font-display text-[22px] font-black tracking-[0.01em] text-gl-fg">
          GAITENS LEISURE
          <span aria-hidden className="size-1.5 rounded-full bg-gl-yellow" />
        </p>
        <BellLink unread={unread} className="-mr-2.5 size-11" />
      </div>

      <div className="flex items-start px-5 pb-[18px] pt-3.5 lg:px-8 lg:pb-6 lg:pt-10">
        <div className="flex items-start">
          <div className="flex flex-col gap-0.5">
            <h1 className="title-shadow lg:title-shadow-lg font-display text-[58px] font-black leading-[54px] tracking-[-0.01em] text-gl-fg lg:text-[80px] lg:leading-[76px]">
              TODAY
            </h1>
            <p className="text-[15px] text-gl-muted lg:mt-2 lg:text-base">
              {date}
              <span className="hidden lg:inline">{'  ·  '}all three venues</span>
            </p>
          </div>
          <VenueStickers className="-mt-[18px] ml-3 lg:-mt-6 lg:ml-5" />
        </div>
        <BellLink
          unread={unread}
          className="ml-auto hidden size-11 rounded-full border border-gl-hairline bg-gl-surface lg:mt-2 lg:flex"
        />
      </div>
    </header>
  )
}
