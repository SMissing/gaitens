import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { BlogPost } from '@/types/database'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { BlogEditor } from '@/components/v2/manage/BlogEditor'

export default async function EditBlogPostPage({ params }: { params: { id: string } }) {
  await requireAdmin()
  const { data } = await createServerClient().from('blog_posts').select('*').eq('id', params.id).maybeSingle()
  if (!data) notFound()
  return (
    <ManageFrame title="Edit post" closeHref="/admin/blog" variant="home" accent="rgb(var(--rgb-spirits-magenta))">
      <BlogEditor post={data as BlogPost} />
    </ManageFrame>
  )
}
