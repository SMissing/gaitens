import { requireAdmin } from '@/lib/auth'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { BlogEditor } from '@/components/v2/manage/BlogEditor'

/** Figma: Manage · New post (75:1169). */
export default async function NewBlogPostPage() {
  await requireAdmin()
  return (
    <ManageFrame title="New post" closeHref="/admin/blog" variant="home" accent="rgb(var(--rgb-spirits-magenta))">
      <BlogEditor />
    </ManageFrame>
  )
}
