import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ArrowLeft, Pencil } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { userCanSeeBlogPost } from '@/lib/blog-visibility'
import { readingMinutes, ROLE_LABEL } from '@/lib/v2/format'
import type { BlogPost } from '@/types/database'
import { Avatar } from '@/components/v2/ui/primitives'
import { CoverArt } from '@/components/v2/ui/CoverArt'

type PageProps = { params: { slug: string } }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const supabase = createServerClient()
  const { data: post } = await supabase
    .from('blog_posts')
    .select('title, excerpt')
    .eq('slug', params.slug)
    .maybeSingle()

  if (!post) {
    return { title: 'Blog' }
  }

  return {
    title: `${post.title} · Blog`,
    description: post.excerpt || undefined,
  }
}

/** Figma: Blog post (70:880). Cover hero, author, then the body with a brighter lead paragraph. */
export default async function BlogPostPage({ params }: PageProps) {
  const user = await requireAuth()
  const supabase = createServerClient()

  const { data: row, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', params.slug)
    .maybeSingle()

  if (error || !row) {
    notFound()
  }

  const post = row as BlogPost
  if (!post.published && user.role !== 'admin') {
    notFound()
  }
  if (post.published && !userCanSeeBlogPost(user.role, post)) {
    notFound()
  }

  const { data: author } = await supabase
    .from('users')
    .select('name, role')
    .eq('id', post.createdBy)
    .maybeSingle()

  const paragraphs = post.body.trim().split(/\n\s*\n/).filter(Boolean)
  const date = new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <article className="relative mx-auto min-h-dvh w-full max-w-[720px] lg:pt-8">
      <CoverArt seed={post.slug} className="h-[300px] lg:mx-8 lg:rounded-[20px]">
        <Link
          href="/blog"
          aria-label="Back to the blog"
          className="absolute left-4 top-[max(calc(env(safe-area-inset-top)+12px),56px)] flex size-9 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60 lg:top-4"
        >
          <ArrowLeft className="size-[18px]" strokeWidth={2.2} />
        </Link>
        <h1 className="absolute inset-x-5 bottom-5 line-clamp-3 font-display text-5xl font-black uppercase leading-[46px] text-white">
          {post.title}
        </h1>
      </CoverArt>

      <div className="flex flex-col gap-3.5 px-5 pb-10 pt-5 lg:px-8">
        {!post.published && (
          <p className="rounded-xl bg-gl-amber/[0.16] px-3 py-2 text-xs font-semibold text-gl-amber">
            Draft: only admins can see this
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar name={author?.name ?? 'Gaitens'} className="size-8 text-xs" />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-gl-fg">{author?.name ?? 'Gaitens Leisure'}</span>
              <span className="truncate text-xs text-gl-muted">
                {[author?.role ? ROLE_LABEL[author.role] : null, date, `${readingMinutes(post.body)} min read`]
                  .filter(Boolean)
                  .join('  ·  ')}
              </span>
            </div>
          </div>
          {user.role === 'admin' && (
            <Link
              href={`/admin/blog/${post.id}/edit`}
              className="flex shrink-0 items-center gap-1 text-xs font-semibold text-gl-muted hover:text-gl-fg"
            >
              <Pencil className="size-3.5" />
              Edit
            </Link>
          )}
        </div>
        <h2 className="text-[26px] font-bold leading-[30px] tracking-[-0.03em] text-gl-fg">{post.title}</h2>
        {paragraphs.map((p, i) => (
          <p
            key={i}
            className={i === 0 ? 'whitespace-pre-line text-base leading-[25px] text-gl-fg/90' : 'whitespace-pre-line text-base leading-[25px] text-gl-muted'}
          >
            {p}
          </p>
        ))}
      </div>
    </article>
  )
}
