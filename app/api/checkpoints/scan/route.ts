import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { checkStatus, type Checkpoint } from '@/lib/v2/checkpoints'

const scanSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{32}$/, 'That isn’t a checkpoint code'),
  note: z.string().trim().max(500).nullable().optional(),
})

// POST - Log a check at a QR checkpoint. Any signed-in staff member can scan.
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth()
    const { token, note } = scanSchema.parse(await request.json())
    const supabase = createAdminClient()

    const { data: checkpoint } = await supabase
      .from('checkpoints')
      .select('*')
      .eq('token', token)
      .eq('active', true)
      .maybeSingle()
    if (!checkpoint) {
      return NextResponse.json({ error: 'This checkpoint isn’t in use any more' }, { status: 404 })
    }

    const { data: scan, error } = await supabase
      .from('checkpoint_scans')
      .insert({ checkpointId: checkpoint.id, userId: user.id, note: note || null })
      .select('scannedAt')
      .single()
    if (error) throw error

    const { dueAt } = checkStatus(checkpoint as Checkpoint, scan.scannedAt)
    return NextResponse.json({ name: checkpoint.name, scannedAt: scan.scannedAt, nextDueAt: dueAt?.toISOString() ?? null })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in POST /api/checkpoints/scan:', error)
    return NextResponse.json({ error: 'Failed to log the check' }, { status: 500 })
  }
}
