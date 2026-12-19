import Link from 'next/link'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { Achievement } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { BadgeManager } from '@/components/v2/manage/BadgeManager'

/** Manage · Badges: create badges (Figma New badge 74:1031) and award them by hand. */
export default async function ManageBadgesPage() {
  await requireManager()
  const supabase = createServerClient()
  const [{ data: badges }, { data: people }, { data: earned }] = await Promise.all([
    supabase.from('achievements').select('*').order('name'),
    supabase.from('users').select('id, name, site').eq('active', true).order('name'),
    supabase.from('user_achievements').select('achievementId').eq('completed', true),
  ])
  const counts = (earned ?? []).reduce<Record<string, number>>((m, e) => ({ ...m, [e.achievementId]: (m[e.achievementId] ?? 0) + 1 }), {})

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="learn" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Badges"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          action={
            <Link href="/manage/approvals?tab=badges" className="rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
              Requests
            </Link>
          }
        />
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <BadgeManager badges={(badges ?? []) as Achievement[]} people={people ?? []} earned={counts} />
        </div>
      </div>
    </div>
  )
}
