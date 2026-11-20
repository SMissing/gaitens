import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/db'
import { sendPushNotificationToUser } from '@/lib/push-notifications'
import { formatClock } from '@/lib/v2/checkpoints'
import { getCheckpoints } from '@/lib/v2/checkpoints-data'

/**
 * Vercel cron (vercel.json, every 5 minutes): tells managers when a checkpoint is more than
 * GRACE_MINUTES past its due time. checkpoint_alerts makes it once per missed check.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const late = (await getCheckpoints()).filter(cp => cp.state === 'late' && cp.dueAt)
  if (late.length === 0) return NextResponse.json({ alerted: 0 })

  const supabase = createAdminClient()
  const { data: managers } = await supabase
    .from('users')
    .select('id')
    .in('role', ['manager', 'admin'])
    .eq('active', true)

  let alerted = 0
  for (const cp of late) {
    // Insert first; a duplicate (same checkpoint and due time) means managers already know
    const { error } = await supabase.from('checkpoint_alerts').insert({ checkpointId: cp.id, dueAt: cp.dueAt })
    if (error) {
      if (error.code !== '23505') console.error('Error recording checkpoint alert:', error)
      continue
    }
    alerted++
    const where = cp.venue ? ` at ${cp.venue}` : ''
    await Promise.all(
      (managers ?? []).map(m =>
        sendPushNotificationToUser(
          m.id,
          `Check missed: ${cp.name}`,
          `${cp.name}${where} was due at ${formatClock(new Date(cp.dueAt!))} and hasn't been scanned.`,
          { url: '/manager/checkpoints' }
        ).catch(() => {})
      )
    )
  }

  return NextResponse.json({ alerted })
}
