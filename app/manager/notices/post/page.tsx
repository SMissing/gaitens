import { requireManager } from '@/lib/auth'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { NoticeEditor } from '@/components/v2/manage/NoticeEditor'

/** Figma: Manage · New notice (66:843). */
export default async function PostNoticePage() {
  await requireManager()
  return (
    <ManageFrame title="New notice" closeHref="/notices" variant="home">
      <NoticeEditor />
    </ManageFrame>
  )
}
