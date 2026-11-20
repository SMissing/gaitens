import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { formatVotingMonth, getCurrentVotingMonth } from '@/lib/date-utils'
import { cn } from '@/lib/utils'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { Avatar, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { ROLE_LABEL } from '@/lib/v2/format'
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
    supabase
      .from('employee_votes')
      .select('id, nomineeId, reason, createdAt, voters:voterId(name, role), nominee:nomineeId(name)')
      .eq('month', month)
      .order('createdAt', { ascending: false }),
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

  // Every vote, as V1's admin view showed: who voted, for whom, and why
  const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v) ?? null
  const allVotes = (votes ?? []).map(v => {
    const voter = one(v.voters as { name: string; role: string } | { name: string; role: string }[] | null)
    const nominee = one(v.nominee as { name: string } | { name: string }[] | null)
    return { id: v.id as string, voter: voter?.name ?? 'Someone', voterRole: voter?.role ?? 'staff', nominee: nominee?.name ?? 'Unknown', reason: v.reason as string | null, createdAt: v.createdAt as string }
  })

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

        <section>
          <SectionLabel className="text-gl-you" aside={String(allVotes.length)}>
            All votes
          </SectionLabel>
          {allVotes.length === 0 ? (
            <Surface className="px-4 py-5 text-[15px] text-gl-muted">No votes yet this month.</Surface>
          ) : (
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {allVotes.map(v => (
                  <li key={v.id} className="flex gap-3 px-3.5 py-3">
                    <Avatar name={v.voter} className="size-9 text-xs" />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-[15px] text-gl-fg">
                        <span className="font-semibold">{v.voter}</span>
                        <span className="text-gl-muted"> voted for </span>
                        <span className="font-semibold">{v.nominee}</span>
                      </span>
                      {v.reason && <span className="text-[14px] leading-5 text-gl-fg/85">&ldquo;{v.reason}&rdquo;</span>}
                      <span className="text-xs text-gl-subtle">
                        {`${ROLE_LABEL[v.voterRole] ?? v.voterRole}  ·  ${new Date(v.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Surface>
          )}
        </section>
      </div>
    </ManageFrame>
  )
}
