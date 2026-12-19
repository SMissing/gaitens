import { requireAdmin } from '@/lib/auth'
import { getAccounts } from '@/lib/v2/accounts'
import { REFUSAL_VENUES } from '@/lib/v2/refusals'
import { AdminFrame } from '@/components/v2/admin/AdminFrame'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { PopNumber } from '@/components/v2/ui/PopNumber'

export const metadata = { title: 'Admin · Venues' }

const TONE: Record<string, string> = { Garrison: 'text-garrison-cyan', Spirits: 'text-spirits-cyan', Bassment: 'text-bassment-violet' }

/** Admin · Venues: who runs each venue and how many people work there. */
export default async function AdminVenuesPage() {
  await requireAdmin()
  const accounts = await getAccounts()
  const venues = [...REFUSAL_VENUES, null] as const

  return (
    <AdminFrame subtitle="Who runs each venue">
      {venues.map(v => {
        const people = accounts.filter(a => a.site === v)
        const managers = people.filter(a => a.role === 'manager' || a.role === 'admin')
        return (
          <section key={v ?? 'all'}>
            <SectionLabel className={v ? TONE[v] : 'text-gl-muted'}>{v ?? 'All venues'}</SectionLabel>
            <Surface className="flex flex-col gap-3 p-4">
              <p className="flex items-end gap-2">
                <span className="font-display text-[34px] font-black leading-none text-gl-fg"><PopNumber value={people.length} /></span>
                <span className="pb-0.5 text-sm text-gl-muted">{people.length === 1 ? 'account' : 'accounts'}</span>
              </p>
              <p className="text-sm text-gl-muted">
                {managers.length ? managers.map(m => m.name).join(', ') : 'No manager set'}
              </p>
            </Surface>
          </section>
        )
      })}
    </AdminFrame>
  )
}
