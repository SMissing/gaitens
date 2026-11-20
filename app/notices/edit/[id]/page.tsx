import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { Notice } from '@/types/database'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { NoticeEditor } from '@/components/v2/manage/NoticeEditor'

export default async function EditNoticePage({ params }: { params: { id: string } }) {
  await requireAdmin()
  const { data } = await createServerClient().from('notices').select('*').eq('id', params.id).maybeSingle()
  if (!data) notFound()

  return (
    <ManageFrame title="Edit notice" closeHref="/notices" variant="home">
      <NoticeEditor notice={data as Notice} />
    </ManageFrame>
  )
}
