import Link from 'next/link'
import { Plus } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { BarredScreen, type BarredRow } from '@/components/v2/manage/BarredScreen'

/** Figma: Manage · Barred list (63:654). */
export default async function BarredPage() {
  await requireManager()
  const { data } = await createServerClient()
    .from('barred_people')
    .select('id, name, imageUrl, reason, barDurationValue, barDurationUnit, barEndDate, createdAt')
    .order('createdAt', { ascending: false })

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Barred list"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          action={
            <Link href="/manage/barred/new" className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
              <Plus className="size-4" />
              Add
            </Link>
          }
        />
        <div className="px-4 pb-10 lg:px-8">
          <BarredScreen people={(data ?? []) as BarredRow[]} />
        </div>
      </div>
    </div>
  )
}
