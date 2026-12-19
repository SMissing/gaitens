import { NextResponse } from 'next/server'
import { logAccess } from '@/lib/v2/access-log'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { REFUSAL_VENUES } from '@/lib/v2/refusals'
import { getRefusals } from '@/lib/v2/refusals-data'
import { renderRefusalsPdf } from '@/lib/v2/refusals-pdf'

export const dynamic = 'force-dynamic'

const KEY = /^\d{4}-\d{2}-\d{2}$/

const schema = z
  .object({
    venue: z.enum(['All', ...REFUSAL_VENUES] as const).default('All'),
    from: z.string().regex(KEY).nullable().optional(),
    to: z.string().regex(KEY).nullable().optional(),
  })
  .refine(f => !f.from || !f.to || f.from <= f.to)

/**
 * GET ?venue=All|Garrison|Spirits|Bassment &from=YYYY-MM-DD &to=YYYY-MM-DD (dates optional: all time)
 * → the refusals log as a PDF, for a licensing visit. Managers and admins only.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user || (user.role !== 'manager' && user.role !== 'admin')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const parsed = schema.safeParse({ venue: params.get('venue') ?? undefined, from: params.get('from'), to: params.get('to') })
  if (!parsed.success) return NextResponse.json({ error: 'Invalid export options' }, { status: 400 })
  const { venue, from = null, to = null } = parsed.data

  try {
    const summary = await getRefusals({ venue, from, to })
    const pdf = await renderRefusalsPdf(summary)
    await logAccess(user, {
      action: 'download',
      resource: 'refusals_export',
      venue: venue === 'All' ? null : venue,
      detail: `${summary.refusals.length} refusals, ${from ?? 'start'} to ${to ?? 'today'}`,
    })
    const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' })
    const filename = `Refusals log - ${venue === 'All' ? 'All venues' : venue} - ${date}.pdf`
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    console.error('GET /api/refusals/export', error)
    return NextResponse.json({ error: 'Could not build the PDF' }, { status: 500 })
  }
}
