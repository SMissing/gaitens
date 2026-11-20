import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireManager } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { checkpointSchema } from '@/lib/v2/checkpoint-schema'

const patchSchema = z.union([
  checkpointSchema,
  z.object({ active: z.boolean() }),
  z.object({ rotateToken: z.literal(true) }),
])

// PATCH - Edit a checkpoint, archive/restore it ({ active }), or reprint its QR ({ rotateToken: true })
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireManager()
    const body = patchSchema.parse(await request.json())
    const update: Record<string, unknown> = { updatedAt: new Date().toISOString() }
    if ('active' in body) update.active = body.active
    else if ('rotateToken' in body) update.token = crypto.randomUUID().replace(/-/g, '')
    else
      Object.assign(update, {
        name: body.name,
        venue: body.venue || null,
        intervalMinutes: body.intervalMinutes,
        activeFrom: body.activeFrom || null,
        activeTo: body.activeTo || null,
      })

    const { data, error } = await createAdminClient()
      .from('checkpoints')
      .update(update)
      .eq('id', params.id)
      .select()
      .maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Checkpoint not found' }, { status: 404 })
    return NextResponse.json({ checkpoint: data })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    }
    console.error('Error in PATCH /api/checkpoints/[id]:', error)
    return NextResponse.json({ error: 'Failed to update checkpoint' }, { status: 500 })
  }
}
