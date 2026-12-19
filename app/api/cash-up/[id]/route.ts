import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { authorisedApiUser, getCashUp, isManagerRole, updateCashUp } from '@/lib/v2/cash-up-data'
import { figuresSchema } from '@/lib/v2/cash-up-schema'

export const dynamic = 'force-dynamic'

/**
 * One cash up. Managers and admins.
 *   GET   → { cashUp } with its till, who did it and its lines
 *   PATCH { floatPence, counts, receipts, payouts } → correct it: the original is kept, replaced by
 *         a corrected copy (totals worked out again); answers with the corrected one, which has a new id
 */

async function manager() {
  const user = await authorisedApiUser()
  if (!user) return { denied: NextResponse.json({ error: 'Sign in' }, { status: 401 }) }
  if (!isManagerRole(user.role)) return { denied: NextResponse.json({ error: 'Not allowed' }, { status: 403 }) }
  return { user }
}

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id)

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const { denied } = await manager()
  if (denied) return denied
  if (!isId(params.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const cashUp = await getCashUp(params.id)
  if (!cashUp) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ cashUp })
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const { user, denied } = await manager()
  if (denied) return denied
  if (!isId(params.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  try {
    const body = figuresSchema.parse(await request.json())
    const result = await updateCashUp(user, params.id, body)
    if (!result) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if ('stale' in result || 'conflict' in result) {
      return NextResponse.json({ error: 'This cash up has already been changed. Close it and open it again.' }, { status: 409 })
    }
    if (!('id' in result)) return NextResponse.json({ error: 'error' in result ? result.error : 'That didn’t save. Try again.' }, { status: 400 })
    return NextResponse.json({ cashUp: await getCashUp(result.id) })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error('Error in PATCH /api/cash-up/[id]:', error)
    return NextResponse.json({ error: 'That didn’t save. Try again.' }, { status: 500 })
  }
}
