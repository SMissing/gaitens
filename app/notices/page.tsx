import { Suspense } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { getNoticesForUser } from '@/lib/v2/notices-data'
import { NewsLayout } from '@/components/v2/news/NewsLayout'
import { NoticesScreen } from '@/components/v2/news/NoticesScreen'

export default async function NoticesPage() {
  const user = await requireAuth()
  const notices = await getNoticesForUser(user)
  const canPost = user.role === 'manager' || user.role === 'admin'

  return (
    <NewsLayout
      action={
        canPost && (
          <Link
            href="/manager/notices/post"
            className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
          >
            <Plus className="size-4" />
            Post a notice
          </Link>
        )
      }
    >
      <Suspense>
        <NoticesScreen notices={notices} canEdit={user.role === 'admin'} />
      </Suspense>
    </NewsLayout>
  )
}
