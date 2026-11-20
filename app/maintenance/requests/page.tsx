import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { canWorkFixes, type FixStatus } from '@/lib/v2/fixes'
import { getFixRequests } from '@/lib/v2/fixes-data'
import { MaintenanceLayout } from '@/components/v2/maintenance/MaintenanceLayout'
import { FixList } from '@/components/v2/fixes/FixList'

const TABS: { status: FixStatus; label: string }[] = [
  { status: 'open', label: 'Open' },
  { status: 'booked', label: 'Booked' },
  { status: 'done', label: 'Done' },
]

const URGENCY_RANK = { urgent: 0, week: 1, low: 2 } as const

/** Figma: Maintenance · requests (126:1507). For the maintenance team and managers. */
export default async function MaintenanceRequestsPage({ searchParams }: { searchParams: { status?: string } }) {
  const user = await requireAuth()
  if (!canWorkFixes(user)) redirect('/fix')

  const status: FixStatus = TABS.some(t => t.status === searchParams.status) ? (searchParams.status as FixStatus) : 'open'
  const all = await getFixRequests({ limit: 300 })
  const counts = Object.fromEntries(TABS.map(t => [t.status, all.filter(f => f.status === t.status).length]))
  const shown = all
    .filter(f => f.status === status)
    .sort((a, b) =>
      status === 'done'
        ? (b.doneAt ?? '').localeCompare(a.doneAt ?? '')
        : status === 'booked'
          ? (a.bookedFor ?? '').localeCompare(b.bookedFor ?? '')
          : URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]
    )

  return (
    <MaintenanceLayout
      openRequests={counts.open}
      showBack={user.role !== 'maintenance'}
      below={
        <nav aria-label="Status" className="flex gap-2">
          {TABS.map(t => (
            <Link
              key={t.status}
              href={`/maintenance/requests?status=${t.status}`}
              aria-current={status === t.status ? 'page' : undefined}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-3.5 py-[7px] text-[13px] font-semibold',
                status === t.status ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
              )}
            >
              {t.label}
              {t.status !== 'done' && counts[t.status] > 0 && <span className="opacity-60">{counts[t.status]}</span>}
            </Link>
          ))}
        </nav>
      }
    >
      <FixList
        fixes={shown}
        canWork
        empty={status === 'open' ? 'Nothing waiting. Nice.' : status === 'booked' ? 'Nothing booked in.' : 'Nothing fixed yet.'}
      />
    </MaintenanceLayout>
  )
}
