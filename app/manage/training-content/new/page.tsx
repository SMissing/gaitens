import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { ModuleEditor } from '@/components/v2/manage/ModuleEditor'

export default async function NewModulePage() {
  await requireManager()
  const { data } = await createServerClient().from('training_courses').select('category').eq('active', true)
  const categories = Array.from(new Set((data ?? []).map(r => r.category).filter(Boolean))) as string[]
  return (
    <ManageFrame title="New module" closeHref="/manage/training-content">
      <ModuleEditor categories={categories} />
    </ManageFrame>
  )
}
