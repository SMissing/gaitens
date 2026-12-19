import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { ROLE_LABEL } from '@/lib/v2/format'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Avatar, SectionLabel, Surface } from '@/components/v2/ui/primitives'

function when(iso: string) {
  const d = new Date(iso)
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000)
  if (days < 1) return `Today ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })}`
  if (days < 2) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** Figma: Manage · Disclaimer log (75:1078). Who agreed to the barred list terms, and when. */
export default async function DisclaimerLogPage() {
  await requireAdmin()
  const supabase = createServerClient()
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)

  const [{ data: people }, { count: thisMonth }] = await Promise.all([
    supabase
      .from('users')
      .select('id, name, role, site, barredDisclaimerAcceptCount, barredDisclaimerLastAcceptedAt')
      .in('role', ['manager', 'admin'])
      .eq('active', true),
    supabase.from('barred_disclaimer_acceptances').select('id', { count: 'exact', head: true }).gte('acceptedAt', monthStart.toISOString()),
  ])

  const rows = (people ?? []).sort(
    (a, b) => (b.barredDisclaimerLastAcceptedAt ?? '').localeCompare(a.barredDisclaimerLastAcceptedAt ?? '')
  )

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Disclaimer log" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-violet))" compact>
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">Who agreed to the barred list terms, and when.</p>
        </SubPageHeader>
        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { v: thisMonth ?? 0, l: 'agreements this month' },
              { v: rows.length, l: 'managers and admins' },
            ].map(s => (
              <Surface key={s.l} className="flex flex-col p-4">
                <span className="font-display text-[32px] font-black leading-9 text-gl-fg">{s.v}</span>
                <span className="text-xs text-gl-muted">{s.l}</span>
              </Surface>
            ))}
          </div>
          <section>
            <SectionLabel className="text-gl-you">People</SectionLabel>
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {rows.map(p => (
                  <li key={p.id} className="flex items-center gap-3 px-3.5 py-3">
                    <Avatar name={p.name} className="size-9 text-xs" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-semibold text-gl-fg">{p.name}</span>
                      <span className="truncate text-xs text-gl-muted">{[ROLE_LABEL[p.role], p.site].filter(Boolean).join('  ·  ')}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end">
                      <span className="text-sm font-semibold text-gl-fg">
                        {p.barredDisclaimerAcceptCount ? `${p.barredDisclaimerAcceptCount} times` : 'Never'}
                      </span>
                      {p.barredDisclaimerLastAcceptedAt && (
                        <span className="text-[11px] text-gl-subtle">{when(p.barredDisclaimerLastAcceptedAt)}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </Surface>
          </section>
        </div>
      </div>
    </div>
  )
}
