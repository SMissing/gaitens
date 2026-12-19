import Link from 'next/link'
import type { ReactNode } from 'react'
import { Award, CalendarDays, GraduationCap, Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ProgressBar, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import type { HomeData } from '@/lib/v2/home-data'
import { PopNumber } from '@/components/v2/ui/PopNumber'

function StatTile({
  href,
  icon,
  label,
  value,
  sub,
  children,
}: {
  href: string
  icon: ReactNode
  label: string
  value: string
  sub: string
  children?: ReactNode
}) {
  return (
    <Link href={href} className="group block">
      <Surface className="flex h-full flex-col gap-2.5 p-3.5 transition-colors group-hover:border-white/15">
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-gl-muted [&_svg]:size-4">
          {icon}
          {label}
        </span>
        <span className="flex flex-col">
          <span className="font-display text-4xl font-black tracking-[-0.01em] text-gl-fg"><PopNumber value={value} /></span>
          <span className="text-xs text-gl-subtle">{sub}</span>
        </span>
        <span className="mt-auto">{children}</span>
      </Surface>
    </Link>
  )
}

/** Seven segments, Monday to Sunday, lit for each day this week with a check-in. */
function WeekStreak({ days }: { days: boolean[] }) {
  return (
    <span className="flex gap-[3px]" aria-label={`${days.filter(Boolean).length} of 7 days this week`}>
      {days.map((on, i) => (
        <span key={i} className={cn('h-1 flex-1 rounded-[2px]', on ? 'bg-gl-yellow' : 'bg-gl-raised')} />
      ))}
    </span>
  )
}

/** Figma: "At a glance" (96:1785). Time off, training, XP and badges. */
export function AtAGlance({ data }: { data: HomeData }) {
  const { training, timeOff, badges } = data
  const fmt = new Intl.NumberFormat('en-GB')

  return (
    <section>
      <SectionLabel className="text-gl-learn">At a glance</SectionLabel>
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile
          href="/holidays"
          icon={<CalendarDays className="text-gl-green" strokeWidth={2.4} />}
          label="Time off"
          value={String(timeOff.usedDays + timeOff.upcomingDays)}
          sub={
            timeOff.pending
              ? `days booked  ·  ${timeOff.pending} pending`
              : `${timeOff.usedDays} used  ·  ${timeOff.upcomingDays} to come`
          }
        >
          <ProgressBar
            percent={
              timeOff.usedDays + timeOff.upcomingDays
                ? (timeOff.usedDays / (timeOff.usedDays + timeOff.upcomingDays)) * 100
                : 0
            }
            className="bg-gl-green"
          />
        </StatTile>
        <StatTile
          href="/training"
          icon={<GraduationCap className="text-gl-learn" strokeWidth={2.2} />}
          label="Training"
          value={`${training.percent}%`}
          sub={training.total ? `${training.completed} of ${training.total} done` : 'Nothing set yet'}
        >
          <ProgressBar percent={training.percent} className="bg-gl-learn" />
        </StatTile>
        <StatTile
          href="/training"
          icon={<Star className="text-gl-yellow" strokeWidth={2.4} />}
          label="XP"
          value={fmt.format(data.xp)}
          sub={`${data.streak} day streak`}
        >
          <WeekStreak days={data.weekCheckIns} />
        </StatTile>
        <StatTile
          href="/achievements"
          icon={<Award className="text-garrison-cyan" strokeWidth={2.4} />}
          label="Badges"
          value={String(badges.earned)}
          sub={`of ${badges.total} earned`}
        >
          <ProgressBar
            percent={badges.total ? (badges.earned / badges.total) * 100 : 0}
            className="bg-garrison-cyan"
          />
        </StatTile>
      </div>
    </section>
  )
}
