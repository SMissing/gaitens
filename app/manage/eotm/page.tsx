import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { formatVotingMonth, getCurrentVotingMonth } from '@/lib/date-utils'
import { cn } from '@/lib/utils'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { EotmPicker, type Tally } from '@/components/v2/manage/EotmPicker'

function previousMonth(month: string) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Figma: Manage · Pick Employee of the Month (74:1102). Admins only, like /api/employee-winners. */
export default async function EotmAdminPage({ searchParams }: { searchParams: { month?: string } }) {
  await requireAdmin()
  const current = getCurrentVotingMonth()
  const last = previousMonth(current)
  const month = searchParams.month === last ? last : current
  const supabase = createServerClient()

  const [{ data: votes }, { data: staff }, { data: winners }] = await Promise.all([
    supabase.from('employee_votes').select('nomineeId, reason, voters:voterId(role)').eq('month', month),
    supabase.from('users').select('id, name, site').eq('role', 'staff'),
    supabase.from('employee_winners').select('userId, type').eq('month', month),
  ])

  const byId = new Map((staff ?? []).map(s => [s.id, s]))
  const tally = (managerVotes: boolean): Tally[] => {
    const map = new Map<string, Tally>()
    for (const v of votes ?? []) {
      const voter = Array.isArray(v.voters) ? v.voters[0] : (v.voters as { role: string } | null)
      const isManager = voter?.role === 'manager' || voter?.role === 'admin'
      if (isManager !== managerVotes) continue
      const s = byId.get(v.nomineeId)
      if (!s) continue
      const t = map.get(s.id) ?? { id: s.id, name: s.name, site: s.site, votes: 0, reason: null }
      t.votes++
      if (!t.reason && v.reason) t.reason = v.reason
      map.set(s.id, t)
    }
    return Array.from(map.values()).sort((a, b) => b.votes - a.votes).slice(0, 5)
  }

  const months = [
    { key: current, label: formatVotingMonth(current) },
    { key: last, label: formatVotingMonth(last) },
  ]

  return (
    <ManageFrame title="Employee of the Month" closeHref="/manage" variant="home" subtitle="Pick a staff winner and a manager winner from the votes.">
      <div className="flex flex-col gap-5">
        <div className="flex gap-2">
          {months.map(m => (
            <Link
              key={m.key}
              href={`/manage/eotm?month=${m.key}`}
              className={cn('rounded-full border px-3.5 py-[7px] text-[13px] font-semibold', month === m.key ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')}
            >
              {m.label}
            </Link>
          ))}
        </div>
        <EotmPicker
          key={month}
          month={month}
          staff={tally(false)}
          managers={tally(true)}
          current={{
            staff: winners?.find(w => w.type === 'staff_pick')?.userId ?? null,
            manager: winners?.find(w => w.type === 'manager_pick')?.userId ?? null,
          }}
        />
      </div>
    </ManageFrame>
  )
}
