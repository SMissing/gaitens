/**
 * RELEASE ONLY. Do not run while V1 is live: V1 shows barred photos by their public URL.
 *
 * Deletes the public copies of barred-list photos from `photo-albums`, after checking every one
 * has a private copy in `barred-photos`. Run scripts/copy-barred-photos.ts first.
 *
 *   npx tsx --env-file=.env scripts/release/delete-public-barred-photos.ts --yes-v1-is-retired
 *
 * Without the flag it only reports what it would delete.
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ycfemtinonheyjtndyrm.supabase.co'
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!key) {
  console.error('SUPABASE_SERVICE_ROLE_KEY is not set (run with --env-file=.env)')
  process.exit(1)
}
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
const really = process.argv.includes('--yes-v1-is-retired')

async function main() {
  const { data: rows, error } = await admin.from('barred_people').select('"imagePath"').not('imagePath', 'is', null)
  if (error) throw error
  const paths = (rows as { imagePath: string }[]).map(r => r.imagePath)

  const { data: priv } = await admin.storage.from('barred-photos').list('barred', { limit: 10000 })
  const have = new Set((priv ?? []).map(o => `barred/${o.name}`))
  const missing = paths.filter(p => !have.has(p))
  if (missing.length) {
    console.error(`${missing.length} photos have no private copy yet. Run scripts/copy-barred-photos.ts first.`)
    process.exit(1)
  }

  // Everything in the public barred/ folder, including photos of people since removed from the list
  const { data: pub } = await admin.storage.from('photo-albums').list('barred', { limit: 10000 })
  const publicPaths = (pub ?? []).map(o => `barred/${o.name}`)
  console.log(`${publicPaths.length} public barred photos ${really ? 'will be deleted' : 'would be deleted (dry run)'}`)
  if (!really || publicPaths.length === 0) return

  const { error: rmError } = await admin.storage.from('photo-albums').remove(publicPaths)
  if (rmError) throw rmError
  console.log('Deleted. Barred photos now only exist in the private bucket.')
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
