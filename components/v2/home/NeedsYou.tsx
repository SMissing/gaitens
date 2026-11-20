import Link from 'next/link'
import { CalendarClock, ChevronRight, GraduationCap, Megaphone, Vote, type LucideIcon } from 'lucide-react'
import { IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'

export interface NeedsYouItem {
  key: string
  title: string
  meta: string
  href: string
  icon: 'training' | 'notice' | 'vote' | 'meeting'
  /** Yellow pill call to action instead of a chevron */
  action?: string
}

const ICONS: Record<NeedsYouItem['icon'], { icon: LucideIcon; tone: string }> = {
  training: { icon: GraduationCap, tone: 'bg-gl-learn/[0.16] text-gl-learn' },
  notice: { icon: Megaphone, tone: 'bg-gl-amber/[0.16] text-gl-amber' },
  vote: { icon: Vote, tone: 'bg-gl-calendar/[0.16] text-gl-calendar' },
  meeting: { icon: CalendarClock, tone: 'bg-gl-manage/[0.16] text-gl-manage' },
}

/** Faint vertical bars fading in from the left (Figma: "Op-art texture" on the Needs you card). */
function OpArtTexture() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-y-0 right-0 w-[150px]"
      style={{
        backgroundImage: 'repeating-linear-gradient(90deg, #fff 0 3px, transparent 3px 8px)',
        maskImage: 'linear-gradient(90deg, rgb(0 0 0 / 0), rgb(0 0 0 / 0.16))',
        WebkitMaskImage: 'linear-gradient(90deg, rgb(0 0 0 / 0), rgb(0 0 0 / 0.16))',
      }}
    />
  )
}

/** Figma: "Needs you" (96:1738). The things waiting on this person today. */
export function NeedsYou({ items }: { items: NeedsYouItem[] }) {
  return (
    <section>
      <SectionLabel className="text-gl-you" aside={items.length || undefined}>
        Needs you
      </SectionLabel>
      <Surface>
        <OpArtTexture />
        {items.length === 0 ? (
          <p className="relative px-3.5 py-5 text-[15px] text-gl-muted">You&apos;re all caught up.</p>
        ) : (
          <ul className="relative divide-y divide-gl-hairline">
            {items.map(item => {
              const { icon: Icon, tone } = ICONS[item.icon]
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-white/[0.03]"
                  >
                    <IconTile className={tone}>
                      <Icon />
                    </IconTile>
                    <span className="flex min-w-0 flex-1 flex-col gap-px">
                      <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-gl-fg">
                        {item.title}
                      </span>
                      <span className="truncate text-[13px] text-gl-muted">{item.meta}</span>
                    </span>
                    {item.action ? (
                      <span className="shrink-0 rounded-full bg-gl-yellow px-3.5 py-[7px] text-[13px] font-semibold text-gl-ink">
                        {item.action}
                      </span>
                    ) : (
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" strokeWidth={2.2} />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Surface>
    </section>
  )
}
