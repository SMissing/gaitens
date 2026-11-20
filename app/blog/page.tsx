import Link from 'next/link'
import { PenLine } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { plainText, readingMinutes } from '@/lib/v2/format'
import type { BlogPost } from '@/types/database'
import { NewsLayout } from '@/components/v2/news/NewsLayout'
import { Avatar, Surface } from '@/components/v2/ui/primitives'
import { CoverArt } from '@/components/v2/ui/CoverArt'

type ListPost = Pick<BlogPost, 'id' | 'slug' | 'title' | 'excerpt' | 'body' | 'publishedAt' | 'createdAt' | 'createdBy'>

function summary(post: ListPost) {
  return post.excerpt?.trim() || plainText(post.body).slice(0, 140)
}

function shortDate(post: ListPost) {
  return new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/** Figma: News · Blog (70:804). Latest post as a cover card, older posts as rows. */
export default async function BlogPage() {
  const user = await requireAuth()
  const supabase = createServerClient()

  let listQuery = supabase
    .from('blog_posts')
    .select('id, slug, title, excerpt, body, publishedAt, createdAt, createdBy')
    .eq('published', true)

  if (user.role === 'staff') {
    listQuery = listQuery.eq('visibleToStaff', true)
  } else if (user.role === 'manager') {
    listQuery = listQuery.eq('visibleToManager', true)
  } else if (user.role === 'admin') {
    listQuery = listQuery.eq('visibleToAdmin', true)
  }

  const { data: rows, error } = await listQuery.order('publishedAt', { ascending: false, nullsFirst: false })
  if (error) console.error('Error loading blog posts:', error)

  const posts = (rows ?? []) as ListPost[]
  const [latest, ...older] = posts

  const authorIds = Array.from(new Set(posts.map(p => p.createdBy).filter(Boolean)))
  const { data: authors } = authorIds.length
    ? await supabase.from('users').select('id, name').in('id', authorIds)
    : { data: [] as { id: string; name: string }[] }
  const authorName = new Map((authors ?? []).map(a => [a.id, a.name]))

  return (
    <NewsLayout
      action={
        user.role === 'admin' && (
          <Link
            href="/admin/blog"
            className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
          >
            <PenLine className="size-4" />
            Manage posts
          </Link>
        )
      }
    >
      {!latest ? (
        <Surface className="px-4 py-6 text-[15px] text-gl-muted">No posts yet. Check back soon.</Surface>
      ) : (
        <>
          <Link href={`/blog/${latest.slug}`} className="group block">
            <Surface className="rounded-[20px] transition-colors group-hover:border-white/15">
              <CoverArt seed={latest.slug} className="h-[170px] lg:h-[220px]">
                <p className="absolute inset-x-4 bottom-4 line-clamp-2 font-display text-[30px] font-black uppercase leading-[30px] text-white lg:text-4xl lg:leading-9">
                  {latest.title}
                </p>
              </CoverArt>
              <div className="flex flex-col gap-1.5 p-4">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-gl-fg">{latest.title}</h2>
                <p className="line-clamp-2 text-sm leading-5 text-gl-muted">{summary(latest)}</p>
                <div className="flex items-center gap-2">
                  {authorName.get(latest.createdBy) && (
                    <Avatar name={authorName.get(latest.createdBy)!} className="size-[22px] text-[8px]" />
                  )}
                  <span className="text-[13px] font-medium text-gl-subtle">
                    {[authorName.get(latest.createdBy), `${readingMinutes(latest.body)} min read`]
                      .filter(Boolean)
                      .join('  ·  ')}
                  </span>
                </div>
              </div>
            </Surface>
          </Link>

          {older.length > 0 && (
            <ul className="mt-5 divide-y divide-gl-hairline">
              {older.map(post => (
                <li key={post.id}>
                  <Link href={`/blog/${post.slug}`} className="group flex items-center gap-3.5 py-3">
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-[15px] font-semibold leading-5 tracking-[-0.01em] text-gl-fg group-hover:underline">
                        {post.title}
                      </span>
                      <span className="text-[13px] text-gl-subtle">
                        {`${readingMinutes(post.body)} min read  ·  ${shortDate(post)}`}
                      </span>
                    </span>
                    <CoverArt seed={post.slug} className="size-[72px] shrink-0 rounded-xl" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </NewsLayout>
  )
}
