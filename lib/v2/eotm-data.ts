import { createServerClient } from '@/lib/db'
import { getCurrentVotingMonth } from '@/lib/date-utils'

export interface EotmWinner {
  id: string
  name: string
  site: string | null
  type: string
}

export interface EotmSpotlight {
  /** YYYY-MM the winners were picked for */
  month: string
  winners: EotmWinner[]
  /** What voters wrote about the winners that month (anonymous) */
  reasons: string[]
}

function previousMonth(month: string) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/**
 * The latest Employee of the Month winners for the Home spotlight (same query as the V1 dashboard).
 * Only last month's or this month's winners, so an old pair doesn't linger if nobody's picked since.
 */
export async function getEotmSpotlight(): Promise<EotmSpotlight | null> {
  const supabase = createServerClient()
  const { data: rows } = await supabase
    .from('employee_winners')
    .select('id, userId, month, type, users(id, name, site)')
    .order('month', { ascending: false })
    .limit(4)

  const month = rows?.[0]?.month as string | undefined
  const current = getCurrentVotingMonth()
  if (!month || (month !== current && month !== previousMonth(current))) return null

  const latest = (rows ?? []).filter(r => r.month === month)
  const winners: EotmWinner[] = latest
    .map(r => {
      const u = (Array.isArray(r.users) ? r.users[0] : r.users) as { name: string; site: string | null } | null
      return u ? { id: r.userId as string, name: u.name, site: u.site, type: r.type as string } : null
    })
    .filter((w): w is EotmWinner => w != null)
    // Staff pick first, then manager pick
    .sort((a, b) => (a.type === 'staff_pick' ? -1 : 1) - (b.type === 'staff_pick' ? -1 : 1))
  if (winners.length === 0) return null

  const { data: votes } = await supabase
    .from('employee_votes')
    .select('reason')
    .eq('month', month)
    .in('nomineeId', winners.map(w => w.id))
    .not('reason', 'is', null)
  const reasons = (votes ?? []).map(v => (v.reason as string | null)?.trim()).filter((r): r is string => Boolean(r))

  return { month, winners, reasons }
}
