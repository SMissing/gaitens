import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { weeklyJobSchema } from '@/lib/v2/weekly-jobs-schema'

function isManager(role: string) {
  return role === 'manager' || role === 'admin'
}

// PUT - Managers edit a weekly job (or pause it with active: false)
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireAuth()
  if (!isManager(user.role)) return NextResponse.json({ error: 'Only managers can edit weekly jobs' }, { status: 403 })
  try {
    const body = weeklyJobSchema.partial().parse(await request.json())
    const update: Record<string, unknown> = { ...body, updatedAt: new Date().toISOString() }
    if (body.notes !== undefined) update.notes = body.notes || null
    if (body.venue !== undefined) update.venue = body.venue || null
    const { data, error } = await createAdminClient()
      .from('maintenance_weekly_jobs')
      .update(update)
      .eq('id', params.id)
      .select()
      .maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Job not found' }, { status: 404 })
    return NextResponse.json({ job: data })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in PUT /api/maintenance/weekly-jobs/[id]:', error)
    return NextResponse.json({ error: 'Failed to save the job' }, { status: 500 })
  }
}

// DELETE - Managers remove a weekly job and its ticks
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireAuth()
  if (!isManager(user.role)) return NextResponse.json({ error: 'Only managers can edit weekly jobs' }, { status: 403 })
  const { error } = await createAdminClient().from('maintenance_weekly_jobs').delete().eq('id', params.id)
  if (error) {
    console.error('Error in DELETE /api/maintenance/weekly-jobs/[id]:', error)
    return NextResponse.json({ error: 'Failed to delete the job' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
