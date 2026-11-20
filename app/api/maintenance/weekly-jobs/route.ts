import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { canWorkFixes } from '@/lib/v2/fixes'
import { getWeeklyJobs } from '@/lib/v2/weekly-jobs-data'
import { weeklyJobSchema } from '@/lib/v2/weekly-jobs-schema'

function isManager(role: string) {
  return role === 'manager' || role === 'admin'
}

// GET - The weekly checklist with this week's ticks (maintenance team and managers)
export async function GET() {
  const user = await requireAuth()
  if (!canWorkFixes(user)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  const { jobs, weekStart } = await getWeeklyJobs({ includeInactive: isManager(user.role) })
  return NextResponse.json({ jobs, weekStart })
}

// POST - Managers add a weekly job
export async function POST(request: NextRequest) {
  const user = await requireAuth()
  if (!isManager(user.role)) return NextResponse.json({ error: 'Only managers can edit weekly jobs' }, { status: 403 })
  try {
    const body = weeklyJobSchema.parse(await request.json())
    const { data, error } = await createAdminClient()
      .from('maintenance_weekly_jobs')
      .insert({ ...body, notes: body.notes || null, venue: body.venue || null, createdBy: user.id })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ job: data })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in POST /api/maintenance/weekly-jobs:', error)
    return NextResponse.json({ error: 'Failed to add the job' }, { status: 500 })
  }
}
