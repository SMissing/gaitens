import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireManager } from '@/lib/auth'
import { REPORT_VENUES, getMaintenanceReport, isDateKey, withoutJobs, type ReportVenue } from '@/lib/v2/maintenance-report'
import { renderMaintenanceReportPdf, venueTitle } from '@/lib/v2/maintenance-report-pdf'

export const dynamic = 'force-dynamic'

/**
 * The maintenance log for a venue. Managers only, like the log.
 *   GET  ?venue=Garrison|Spirits|Bassment|Other|All &from=YYYY-MM-DD &to=YYYY-MM-DD (dates optional: all time)
 *        → the PDF, or with &format=json the jobs, for the review step
 *   POST { venue, from, to, exclude: job keys unticked on review } → the PDF without those jobs
 */

const filterSchema = z
  .object({
    venue: z.enum(REPORT_VENUES as [ReportVenue, ...ReportVenue[]]).default('All'),
    from: z.string().refine(isDateKey).nullable().optional(),
    to: z.string().refine(isDateKey).nullable().optional(),
  })
  .refine(f => !f.from || !f.to || f.from <= f.to)

const postSchema = filterSchema.and(z.object({ exclude: z.array(z.string().max(100)).max(5000).default([]) }))

async function pdfResponse(venue: ReportVenue, from: string | null, to: string | null, exclude: string[] = []) {
  const report = withoutJobs(await getMaintenanceReport({ venue, from, to }), exclude)
  const pdf = await renderMaintenanceReportPdf(report)
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' })
  const filename = `Maintenance log - ${venueTitle(venue)} - ${date}.pdf`
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Cache-Control': 'private, no-store',
    },
  })
}

async function authorised() {
  try {
    await requireManager()
    return true
  } catch {
    return false
  }
}

export async function GET(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const params = new URL(request.url).searchParams
  const parsed = filterSchema.safeParse({ venue: params.get('venue') ?? undefined, from: params.get('from'), to: params.get('to') })
  if (!parsed.success) return NextResponse.json({ error: 'Invalid report options' }, { status: 400 })
  const { venue, from = null, to = null } = parsed.data

  try {
    if (params.get('format') === 'json') {
      const report = await getMaintenanceReport({ venue, from, to })
      return NextResponse.json(report, { headers: { 'Cache-Control': 'private, no-store' } })
    }
    return await pdfResponse(venue, from, to)
  } catch (err) {
    console.error('Error in GET /api/maintenance/report:', err)
    return NextResponse.json({ error: 'Could not make the report' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const parsed = postSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid report options' }, { status: 400 })
  const { venue, from = null, to = null, exclude } = parsed.data

  try {
    return await pdfResponse(venue, from, to, exclude)
  } catch (err) {
    console.error('Error in POST /api/maintenance/report:', err)
    return NextResponse.json({ error: 'Could not make the PDF' }, { status: 500 })
  }
}
