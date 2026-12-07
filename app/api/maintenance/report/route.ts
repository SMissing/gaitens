import { NextResponse } from 'next/server'
import { requireManager } from '@/lib/auth'
import { REPORT_VENUES, getMaintenanceReport, isDateKey, type ReportVenue } from '@/lib/v2/maintenance-report'
import { renderMaintenanceReportPdf, venueTitle } from '@/lib/v2/maintenance-report-pdf'

export const dynamic = 'force-dynamic'

/**
 * Download the maintenance log for a venue as an A4 PDF. Managers only, like the log.
 * ?venue=Garrison|Spirits|Bassment|Other|All  &from=YYYY-MM-DD  &to=YYYY-MM-DD (both optional: all time)
 */
export async function GET(request: Request) {
  try {
    await requireManager()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const params = new URL(request.url).searchParams
  const venue = (params.get('venue') ?? 'All') as ReportVenue
  const from = params.get('from')
  const to = params.get('to')
  if (!REPORT_VENUES.includes(venue) || (from && !isDateKey(from)) || (to && !isDateKey(to)) || (from && to && from > to)) {
    return NextResponse.json({ error: 'Invalid report options' }, { status: 400 })
  }

  try {
    const report = await getMaintenanceReport({ venue, from, to })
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
  } catch (err) {
    console.error('Error in GET /api/maintenance/report:', err)
    return NextResponse.json({ error: 'Could not make the PDF' }, { status: 500 })
  }
}
