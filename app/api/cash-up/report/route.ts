import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { CASH_UP_VENUES, isDateKey, type Venue } from '@/lib/v2/cash-up'
import { authorisedApiUser, getCashUpReport, isManagerRole, saveStockCheck } from '@/lib/v2/cash-up-data'
import { cashUpReportFilename, renderCashUpReportPdf } from '@/lib/v2/cash-up-report-pdf'

export const dynamic = 'force-dynamic'

/**
 * Cash-up report for a venue (or all) and period. Managers and admins.
 *   GET  ?venue=&from=&to=             → the report as JSON; &format=pdf → the official PDF
 *   POST { venue, from, to, lines }    → save the stock up/down lines for that venue and period
 */

const filterSchema = z
  .object({
    venue: z.enum(['all', ...CASH_UP_VENUES] as [Venue | 'all', ...(Venue | 'all')[]]),
    from: z.string().refine(isDateKey),
    to: z.string().refine(isDateKey),
  })
  .refine(f => f.from <= f.to, 'The start date is after the end date')

const stockSchema = z.object({
  item: z.string().trim().min(1, 'Name each stock item').max(80),
  quantity: z.number().finite().min(-100_000).max(100_000).refine(q => q !== 0, 'A stock line needs a quantity up or down'),
  unitPricePence: z.number().int().min(0).max(10_000_000),
  note: z.string().trim().max(120).nullable().optional().transform(n => n || null),
})

async function manager() {
  const user = await authorisedApiUser()
  if (!user) return { denied: NextResponse.json({ error: 'Sign in' }, { status: 401 }) }
  if (!isManagerRole(user.role)) return { denied: NextResponse.json({ error: 'Not allowed' }, { status: 403 }) }
  return { user }
}

export async function GET(request: NextRequest) {
  const { user, denied } = await manager()
  if (denied) return denied
  const p = request.nextUrl.searchParams
  const parsed = filterSchema.safeParse({ venue: p.get('venue') ?? 'all', from: p.get('from'), to: p.get('to') })
  if (!parsed.success) return NextResponse.json({ error: 'Pick a venue and dates' }, { status: 400 })
  try {
    const report = await getCashUpReport(parsed.data)
    if (p.get('format') !== 'pdf') return NextResponse.json({ report })
    const pdf = await renderCashUpReportPdf(report, user.name)
    const filename = cashUpReportFilename(report)
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    console.error('Error in GET /api/cash-up/report:', error)
    return NextResponse.json({ error: 'Couldn’t build the report' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const { user, denied } = await manager()
  if (denied) return denied
  try {
    const body = filterSchema.and(z.object({ lines: z.array(stockSchema).max(500) })).parse(await request.json())
    await saveStockCheck(user, { ...body, lines: body.lines.map(l => ({ ...l, note: l.note ?? null })) })
    return NextResponse.json({ report: await getCashUpReport(body) })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error('Error in POST /api/cash-up/report:', error)
    return NextResponse.json({ error: 'The stock lines didn’t save. Try again.' }, { status: 500 })
  }
}
