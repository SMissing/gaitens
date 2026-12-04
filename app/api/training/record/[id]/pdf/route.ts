import { NextResponse } from 'next/server'
import { requireManager } from '@/lib/auth'
import { getTrainingRecord } from '@/lib/v2/training-record'
import { renderTrainingRecordPdf } from '@/lib/v2/training-record-pdf'

export const dynamic = 'force-dynamic'

/** Download one person's training record as an A4 PDF. Managers only, like the page. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireManager()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const record = await getTrainingRecord(params.id)
    if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const pdf = await renderTrainingRecordPdf(record)
    const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' })
    const name = record.person.name.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, ' ') || 'Staff'
    const filename = `Training record - ${name} - ${date}.pdf`
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (err) {
    console.error('Error in GET /api/training/record/[id]/pdf:', err)
    return NextResponse.json({ error: 'Could not make the PDF' }, { status: 500 })
  }
}
