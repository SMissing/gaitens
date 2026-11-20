import { requireManager } from '@/lib/auth'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { BarForm } from '@/components/v2/manage/BarForm'

/** Figma: Manage · Bar someone (74:966). */
export default async function NewBarPage() {
  await requireManager()
  return (
    <ManageFrame title="Bar someone" closeHref="/manage/barred">
      <BarForm />
    </ManageFrame>
  )
}
