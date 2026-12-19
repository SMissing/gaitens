import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Barred-list photos (scripts/86). V2 reads them from the private `barred-photos` bucket through
 * short-lived signed links; the public `photo-albums` copies stay until release because V1 still
 * shows them by public URL (RELEASE_CHECKLIST.md).
 */
export const BARRED_BUCKET = 'barred-photos'
export const PUBLIC_BUCKET = 'photo-albums'

/** How long a signed photo link works. Long enough to look at the list, short enough not to share. */
const SIGNED_SECONDS = 10 * 60

/**
 * Swap each row's public imageUrl for a signed link to the private copy. Rows whose private copy
 * is missing (not copied yet, or uploaded by V1 since) keep their public URL until release.
 * Needs the service-role client.
 */
export async function withSignedPhotos<T extends { imagePath?: string | null; imageUrl: string | null }>(
  admin: SupabaseClient,
  rows: T[]
): Promise<T[]> {
  const paths = Array.from(new Set(rows.map(r => r.imagePath).filter((p): p is string => !!p)))
  if (paths.length === 0) return rows
  const { data, error } = await admin.storage.from(BARRED_BUCKET).createSignedUrls(paths, SIGNED_SECONDS)
  if (error || !data) {
    console.error('Signing barred photos failed', error)
    return rows
  }
  const signed = new Map(data.filter(d => d.signedUrl && !d.error).map(d => [d.path, d.signedUrl]))
  return rows.map(r => (r.imagePath && signed.has(r.imagePath) ? { ...r, imageUrl: signed.get(r.imagePath)! } : r))
}
