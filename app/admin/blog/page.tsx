import Link from 'next/link'
import { ChevronRight, Plus } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { BlogPost } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Surface } from '@/components/v2/ui/primitives'
import { CoverArt } from '@/components/v2/ui/CoverArt'

/** Manage · Blog posts: drafts and live posts, newest edit first. */
export default async function AdminBlogPage() {
  await requireAdmin()
  const { data } = await createServerClient().from('blog_posts').select('*').order('updatedAt', { ascending: false })
  const posts = (data ?? []) as BlogPost[]

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Blog posts"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          action={
            <Link href="/admin/blog/new" className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
              <Plus className="size-4" />
              New post
            </Link>
          }
        />
        <div className="stagger-in px-4 pb-10 lg:px-8">
          {posts.length === 0 ? (
            <Surface className="px-4 py-5 text-[15px] text-gl-muted">No posts yet. Write the first one.</Surface>
          ) : (
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {posts.map(p => (
                  <li key={p.id}>
                    <Link href={`/admin/blog/${p.id}/edit`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
                      <CoverArt seed={p.slug} className="size-12 shrink-0 rounded-xl" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[15px] font-semibold text-gl-fg">{p.title}</span>
                        <span className="text-xs text-gl-muted">
                          {`Edited ${new Date(p.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
                        </span>
                      </span>
                      <span
                        className={
                          p.published
                            ? 'shrink-0 rounded-full bg-gl-green/[0.14] px-2.5 py-1 text-[11px] font-semibold text-gl-green'
                            : 'shrink-0 rounded-full bg-gl-raised px-2.5 py-1 text-[11px] font-semibold text-gl-muted'
                        }
                      >
                        {p.published ? 'Live' : 'Draft'}
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Surface>
          )}
        </div>
      </div>
    </div>
  )
}
