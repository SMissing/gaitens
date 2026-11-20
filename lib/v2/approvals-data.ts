import { createServerClient } from '@/lib/db'
import type { BadgeItem, TimeOffItem } from '@/components/v2/manage/ApprovalCards'

type Row = {
  id: string
  userId: string
  startDate: string
  endDate: string
  reason: string | null
  createdAt: string
  cancellationRequestedAt: string | null
  status: string
  users: { name: string; site: string | null } | { name: string; site: string | null }[] | null
}

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v)

/** Everything waiting on a manager: time off (new and cancellations, with clashes) and badge requests. */
export async function getApprovals(): Promise<{ timeOff: TimeOffItem[]; badges: BadgeItem[] }> {
  const supabase = createServerClient()
  const today = new Date().toISOString().split('T')[0]

  const [{ data: pending }, { data: cancels }, { data: approved }, { data: badgeRows }] = await Promise.all([
    supabase.from('holiday_requests').select('*, users(name, site)').eq('status', 'pending').order('startDate'),
    supabase
      .from('holiday_requests')
      .select('*, users(name, site)')
      .eq('status', 'approved')
      .not('cancellationRequestedAt', 'is', null)
      .order('startDate'),
    // Who is already off from today on, to flag clashes
    supabase.from('holiday_requests').select('userId, startDate, endDate, users(name)').eq('status', 'approved').gte('endDate', today),
    supabase
      .from('badge_requests')
      .select('id, userId, createdAt, achievement:achievements(name, description, "imageUrl")')
      .eq('status', 'pending')
      .order('createdAt'),
  ])

  const clashesFor = (r: Row) =>
    Array.from(
      new Set(
        (approved ?? [])
          .filter(a => a.userId !== r.userId && a.startDate <= r.endDate && a.endDate >= r.startDate)
          .map(a => one(a.users as { name: string } | { name: string }[] | null)?.name.split(' ')[0])
          .filter((n): n is string => Boolean(n))
      )
    )

  const toItem = (r: Row, kind: TimeOffItem['kind']): TimeOffItem => {
    const u = one(r.users)
    return {
      id: r.id,
      name: u?.name ?? 'Someone',
      site: u?.site ?? null,
      startDate: r.startDate,
      endDate: r.endDate,
      reason: r.reason,
      createdAt: kind === 'cancellation_request' ? r.cancellationRequestedAt ?? r.createdAt : r.createdAt,
      kind,
      clashes: kind === 'new_request' ? clashesFor(r) : [],
    }
  }
  const timeOff = [
    ...((pending ?? []) as Row[]).map(r => toItem(r, 'new_request')),
    ...((cancels ?? []) as Row[]).map(r => toItem(r, 'cancellation_request')),
  ]

  const requesterIds = Array.from(new Set((badgeRows ?? []).map(b => b.userId)))
  const { data: requesters } = requesterIds.length
    ? await supabase.from('users').select('id, name').in('id', requesterIds)
    : { data: [] as { id: string; name: string }[] }
  const nameById = new Map((requesters ?? []).map(u => [u.id, u.name]))
  const badges: BadgeItem[] = (badgeRows ?? []).map(b => {
    type A = { name: string; description: string | null; imageUrl: string | null }
    const a = one(b.achievement as unknown as A | A[] | null)
    return {
      id: b.id,
      name: nameById.get(b.userId) ?? 'Someone',
      badgeName: a?.name ?? 'Badge',
      badgeImage: a?.imageUrl ?? null,
      description: a?.description ?? null,
      createdAt: b.createdAt,
    }
  })

  return { timeOff, badges }
}
