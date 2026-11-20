import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { canWorkFixes } from '@/lib/v2/fixes'
import { londonTodayKey, weekStartKey } from '@/lib/v2/weekly-jobs'

// POST - Tick a weekly job off for this week (maintenance team and managers)
export async function POST(_request: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireAuth()
  if (!canWorkFixes(user)) return NextResponse.json({ error: 'Only the maintenance team can tick jobs off' }, { status: 403 })
  const { error } = await createAdminClient()
    .from('maintenance_weekly_job_checks')
    .upsert(
      { jobId: params.id, weekStart: weekStartKey(londonTodayKey()), doneBy: user.id, doneAt: new Date().toISOString() },
      { onConflict: 'jobId,weekStart' }
    )
  if (error) {
    console.error('Error in POST /api/maintenance/weekly-jobs/[id]/check:', error)
    return NextResponse.json({ error: 'That didn’t save' }, { status: error.code === '23503' ? 404 : 500 })
  }
  return NextResponse.json({ ok: true })
}

// DELETE - Untick it for this week
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireAuth()
  if (!canWorkFixes(user)) return NextResponse.json({ error: 'Only the maintenance team can tick jobs off' }, { status: 403 })
  const { error } = await createAdminClient()
    .from('maintenance_weekly_job_checks')
    .delete()
    .eq('jobId', params.id)
    .eq('weekStart', weekStartKey(londonTodayKey()))
  if (error) {
    console.error('Error in DELETE /api/maintenance/weekly-jobs/[id]/check:', error)
    return NextResponse.json({ error: 'That didn’t save' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
