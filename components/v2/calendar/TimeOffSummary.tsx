import Link from 'next/link'
import { Plus } from 'lucide-react'
import type { HolidayRequest, User } from '@/types/database'
import { createServerClient } from '@/lib/db'
import { daysBetween, todayKey } from '@/lib/v2/time-off'
import { TimeOffRequests } from '@/components/v2/calendar/TimeOffRequests'
import { SectionLabel } from '@/components/v2/ui/primitives'

/**
 * Figma: Calendar · Time off requests (50:174) and the desktop "Time off" column (113:2285).
 * No allowance is stored, so this counts approved days taken and booked this year.
 */
export async function TimeOffSummary({
  user,
  limit,
  expanded = false,
  moreHref,
  lessHref,
}: {
  user: User
  /** Requests shown before "See all" */
  limit: number
  expanded?: boolean
  moreHref: string
  lessHref?: string
}) {
  const { data } = await createServerClient()
    .from('holiday_requests')
    .select('*')
    .eq('userId', user.id)
    .order('startDate', { ascending: false })

  const requests = (data ?? []) as HolidayRequest[]
  const today = todayKey()
  const year = today.slice(0, 4)

  let taken = 0
  let booked = 0
  for (const r of requests.filter(r => r.status === 'approved')) {
    for (const day of daysBetween(r.startDate, r.endDate)) {
      if (!day.startsWith(year)) continue
      if (day < today) taken++
      else booked++
    }
  }
  const total = taken + booked

  // Pending and upcoming first, then the rest newest first
  const active = requests.filter(r => r.status === 'pending' || (r.status === 'approved' && r.endDate >= today))
  const rest = requests.filter(r => !active.includes(r))
  const ordered = [...active.sort((a, b) => a.startDate.localeCompare(b.startDate)), ...rest]
  const canToggle = requests.length > limit

  return (
    <div>
      <section className="flex flex-col gap-3">
        <p className="flex items-end gap-3">
          <span className="font-display text-[88px] font-black leading-[80px] tracking-[-0.02em] text-gl-fg lg:text-[72px] lg:leading-[72px]">{total}</span>
          <span className="pb-2 text-lg font-medium text-gl-fg">{total === 1 ? 'day' : 'days'} this year</span>
        </p>
        <div className="flex h-2 gap-1 overflow-hidden rounded-full bg-gl-raised" aria-hidden>
          {total > 0 && (
            <>
              <span className="h-full rounded-full bg-gl-fg" style={{ width: `${(taken / total) * 100}%` }} />
              <span className="h-full rounded-full bg-gl-subtle" style={{ width: `${(booked / total) * 100}%` }} />
            </>
          )}
        </div>
        <div className="flex gap-4 text-[13px] text-gl-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-gl-fg" />
            Taken {taken}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-gl-subtle" />
            Booked {booked}
          </span>
        </div>
      </section>

      <Link
        href="/holidays/book"
        className="mt-6 flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[17px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95"
      >
        <Plus className="size-5" strokeWidth={2.4} />
        Book time off
      </Link>

      {(user.role === 'manager' || user.role === 'admin') && (
        <Link
          href="/holidays/book?mode=manage"
          className="mt-2.5 flex items-center justify-center rounded-[14px] bg-gl-raised px-4 py-[13px] text-[15px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
        >
          See who&apos;s off
        </Link>
      )}

      {user.role === 'admin' && (
        <Link
          href="/holidays/book?mode=add"
          className="mt-2.5 flex items-center justify-center rounded-[14px] bg-gl-raised px-4 py-[13px] text-[15px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
        >
          Add time off for staff
        </Link>
      )}

      <section className="mt-7">
        <SectionLabel
          className="text-gl-you"
          aside={canToggle ? (expanded ? 'Show less' : 'See all') : undefined}
          asideHref={expanded ? lessHref : moreHref}
        >
          Your requests
        </SectionLabel>
        <TimeOffRequests requests={ordered} limit={expanded ? undefined : limit} />
      </section>
    </div>
  )
}
