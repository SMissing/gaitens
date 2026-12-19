import { CheckCircle2, GraduationCap, Trophy } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { formatVotingMonth, getCurrentVotingMonth } from '@/lib/date-utils'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { IconTile, Surface } from '@/components/v2/ui/primitives'
import { EotmVote, type Nominee } from '@/components/v2/home/EotmVote'

const PICK_LABEL: Record<string, string> = { staff_pick: 'Staff pick', manager_pick: 'Manager pick' }

function votingCloses() {
  const now = new Date()
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  const daysLeft = last.getDate() - now.getDate()
  if (daysLeft === 0) return 'voting closes today'
  if (daysLeft < 7) return `voting closes ${last.toLocaleDateString('en-GB', { weekday: 'long' })}`
  return `voting closes ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
}

/** Figma: Employee of the Month (62:587). */
export default async function EmployeeOfTheMonthPage() {
  const user = await requireAuth()
  const supabase = createServerClient()
  const currentMonth = getCurrentVotingMonth()

  const [{ data: vote }, { data: staff }, { data: recentWinners }] = await Promise.all([
    supabase
      .from('employee_votes')
      .select('nomineeId, reason, nominee:nomineeId(name)')
      .eq('voterId', user.id)
      .eq('month', currentMonth)
      .maybeSingle(),
    // Same rules as the API: active staff-level accounts, and staff can't vote for themselves
    supabase.from('users').select('id, name, site').eq('role', 'staff').eq('active', true).order('name'),
    supabase
      .from('employee_winners')
      .select('id, month, type, users(id, name, site)')
      .order('month', { ascending: false })
      .limit(4),
  ])

  const nominees = ((staff ?? []) as Nominee[]).filter(n => user.role !== 'staff' || n.id !== user.id)
  const latestMonth = recentWinners?.[0]?.month
  const winners = (recentWinners ?? []).filter(w => w.month === latestMonth)
  const monthName = new Date().toLocaleDateString('en-GB', { month: 'long' })

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Employee of the Month" backHref="/dashboard" backLabel="Back to Home" compact>
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">{`${monthName}  ·  ${votingCloses()}`}</p>
        </SubPageHeader>

        <div className="stagger-in flex flex-col gap-4 px-4 pb-10 lg:px-8">
          {winners.map(w => {
            const winner = Array.isArray(w.users) ? w.users[0] : w.users
            if (!winner) return null
            return (
              <Surface key={w.id} className="flex items-center gap-3 rounded-2xl p-3">
                <IconTile className="bg-gl-amber/[0.16] text-gl-amber">
                  <Trophy />
                </IconTile>
                <span className="flex min-w-0 flex-col gap-px">
                  <span className="truncate text-[15px] font-semibold text-gl-fg">
                    {`${formatVotingMonth(w.month).split(' ')[0]}: ${winner.name}`}
                  </span>
                  <span className="truncate text-[13px] text-gl-muted">
                    {[PICK_LABEL[w.type], winner.site].filter(Boolean).join('  ·  ')}
                  </span>
                </span>
              </Surface>
            )
          })}

          <Surface className="flex flex-col gap-2.5 p-4">
            <p className="flex items-start gap-2.5 text-sm text-gl-muted">
              <Trophy className="mt-0.5 size-4 shrink-0 text-gl-yellow" />
              <span>
                Two staff win each month and get <span className="font-semibold text-gl-fg">£100 each</span>.
              </span>
            </p>
            <p className="flex items-start gap-2.5 text-sm text-gl-muted">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gl-green" />
              <span>
                To be eligible to win, <span className="font-semibold text-gl-fg">vote for someone</span> this month.
              </span>
            </p>
            <p className="flex items-start gap-2.5 text-sm text-gl-muted">
              <GraduationCap className="mt-0.5 size-4 shrink-0 text-gl-learn" />
              <span>
                You also need at least <span className="font-semibold text-gl-fg">70% of your training</span> done.
              </span>
            </p>
          </Surface>

          <EotmVote
            nominees={nominees}
            currentVote={
              vote
                ? {
                    nomineeId: vote.nomineeId,
                    reason: vote.reason,
                    // Their name even if they've since left the list (account turned off, role changed)
                    nomineeName: (Array.isArray(vote.nominee) ? vote.nominee[0] : (vote.nominee as { name: string } | null))?.name ?? null,
                  }
                : null
            }
          />
        </div>
      </div>
    </div>
  )
}
