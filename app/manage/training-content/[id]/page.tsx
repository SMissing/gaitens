import { notFound } from 'next/navigation'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { TrainingCourse } from '@/types/database'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { ModuleEditor } from '@/components/v2/manage/ModuleEditor'

export default async function EditModulePage({ params }: { params: { id: string } }) {
  await requireManager()
  const supabase = createServerClient()
  const [{ data }, { data: cats }] = await Promise.all([
    supabase.from('training_courses').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('training_courses').select('category').eq('active', true),
  ])
  if (!data) notFound()
  const categories = Array.from(new Set((cats ?? []).map(r => r.category).filter(Boolean))) as string[]
  return (
    <ManageFrame title="Edit module" closeHref="/manage/training-content">
      <ModuleEditor module={data as TrainingCourse} categories={categories} />
    </ManageFrame>
  )
}
