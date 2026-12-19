/**
 * Copy barred-list photos from the public `photo-albums` bucket into the private `barred-photos`
 * bucket (scripts/86). Safe to run again: photos already copied are skipped. Run it now, and once
 * more at release (to catch photos V1 uploaded in the meantime) before deleting the public copies.
 *
 *   npx tsx --env-file=.env scripts/copy-barred-photos.ts
 *
 * Copies only. Never deletes anything.
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ycfemtinonheyjtndyrm.supabase.co'
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!key) {
  console.error('SUPABASE_SERVICE_ROLE_KEY is not set (run with --env-file=.env)')
  process.exit(1)
}
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

async function main() {
  const { data: rows, error } = await admin.from('barred_people').select('id, "imagePath"').not('imagePath', 'is', null)
  if (error) throw error

  const { data: existing } = await admin.storage.from('barred-photos').list('barred', { limit: 10000 })
  const have = new Set((existing ?? []).map(o => `barred/${o.name}`))

  let copied = 0
  let skipped = 0
  const failed: string[] = []
  for (const { imagePath } of rows as { imagePath: string }[]) {
    if (have.has(imagePath)) {
      skipped++
      continue
    }
    const { data: blob, error: dlError } = await admin.storage.from('photo-albums').download(imagePath)
    if (dlError || !blob) {
      failed.push(`${imagePath} (download: ${dlError?.message ?? 'no data'})`)
      continue
    }
    const { error: upError } = await admin.storage
      .from('barred-photos')
      .upload(imagePath, Buffer.from(await blob.arrayBuffer()), { contentType: blob.type || 'image/jpeg', upsert: false })
    if (upError) failed.push(`${imagePath} (upload: ${upError.message})`)
    else copied++
  }

  console.log(`Barred photos: ${copied} copied, ${skipped} already there, ${failed.length} failed`)
  for (const f of failed) console.log(`  failed: ${f}`)
  if (failed.length) process.exit(1)
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
