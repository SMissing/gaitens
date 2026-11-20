import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireManager } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { checkpointSchema } from '@/lib/v2/checkpoint-schema'

// POST - Create a checkpoint (managers and admins)
export async function POST(request: NextRequest) {
  try {
    const user = await requireManager()
    const body = checkpointSchema.parse(await request.json())
    const { data, error } = await createAdminClient()
      .from('checkpoints')
      .insert({
        name: body.name,
        venue: body.venue || null,
        intervalMinutes: body.intervalMinutes,
        activeFrom: body.activeFrom || null,
        activeTo: body.activeTo || null,
        createdBy: user.id,
      })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ checkpoint: data }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in POST /api/checkpoints:', error)
    return NextResponse.json({ error: 'Failed to create checkpoint' }, { status: 500 })
  }
}
