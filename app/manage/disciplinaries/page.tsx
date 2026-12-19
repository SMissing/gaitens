import { Lock } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { logAccess } from '@/lib/v2/access-log'
import { createAdminClient } from '@/lib/db'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { DisciplinaryList, type DisciplinaryRow } from '@/components/v2/manage/DisciplinaryList'

/** Figma: Manage · Disciplinaries (74:1168). Admins only, as the API requires. */
export default async function DisciplinariesPage() {
  const user = await requireAdmin()
  await logAccess(user, { resource: 'disciplinaries', venue: null })
  const supabase = createAdminClient()
  const [{ data: records }, { data: users }] = await Promise.all([
    supabase.from('disciplinaries').select('id, userId, createdBy, reason, createdAt').order('createdAt', { ascending: false }),
    supabase.from('users').select('id, name, site, active').order('name'),
  ])
  const byId = new Map((users ?? []).map(u => [u.id, u]))
  const rows: DisciplinaryRow[] = (records ?? []).map(r => ({
    id: r.id,
    userId: r.userId,
    name: byId.get(r.userId)?.name ?? 'Former staff',
    site: byId.get(r.userId)?.site ?? null,
    reason: r.reason,
    createdAt: r.createdAt,
    by: byId.get(r.createdBy)?.name ?? null,
  }))

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Disciplinaries"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          compact
          action={
            <span className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-surface px-3 py-1.5 text-xs text-gl-muted">
              <Lock className="size-3.5" /> Admins only
            </span>
          }
        />
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <DisciplinaryList rows={rows} people={(users ?? []).filter(u => u.active).map(u => ({ id: u.id, name: u.name, site: u.site }))} />
        </div>
      </div>
    </div>
  )
}
