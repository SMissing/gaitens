import { Suspense } from 'react'
import { requireAuth } from '@/lib/auth'
import { getAlbums } from '@/lib/v2/photos-data'
import { NewsLayout } from '@/components/v2/news/NewsLayout'
import { AddPhotosButton, PhotosScreen } from '@/components/v2/news/PhotosScreen'

export default async function PhotoAlbumPage() {
  const user = await requireAuth()
  const albums = await getAlbums()
  // Matches the API: anyone signed in can post photos, admins delete
  return (
    <NewsLayout action={<AddPhotosButton />}>
      <Suspense>
        <PhotosScreen albums={albums} canDelete={user.role === 'admin'} />
      </Suspense>
    </NewsLayout>
  )
}
