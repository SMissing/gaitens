import { createServerClient } from '@/lib/db'

export interface AlbumPhoto {
  id: string
  imageUrl: string
  title: string | null
  createdAt: string
  uploadedBy: string | null
}

export interface Album {
  /** URL-safe key: the album name, or the upload day for unnamed uploads */
  key: string
  name: string
  photos: AlbumPhoto[]
  latest: string
}

function dayKey(iso: string) {
  return iso.slice(0, 10)
}

function dayName(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/**
 * Photos grouped into albums. Named uploads (photo_albums.title) group by name;
 * older, unnamed uploads group by the day they were uploaded. Newest album first.
 */
export async function getAlbums(): Promise<Album[]> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('photo_albums')
    .select('id, imageUrl, title, createdAt, uploadedBy')
    .order('createdAt', { ascending: false })

  if (error) console.error('Error fetching photos:', error)

  const albums = new Map<string, Album>()
  for (const photo of (data ?? []) as AlbumPhoto[]) {
    const name = photo.title?.trim()
    const key = name ? `n:${name}` : `d:${dayKey(photo.createdAt)}`
    let album = albums.get(key)
    if (!album) {
      album = { key, name: name || dayName(dayKey(photo.createdAt)), photos: [], latest: photo.createdAt }
      albums.set(key, album)
    }
    album.photos.push(photo)
  }
  return Array.from(albums.values())
}
