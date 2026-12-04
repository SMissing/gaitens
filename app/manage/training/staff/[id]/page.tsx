import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, Download } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { trainingVenueLabel } from '@/lib/brick-breaker-training-quiz'
import { ROLE_LABEL } from '@/lib/v2/format'
import { getTrainingRecord, type RecordModule } from '@/lib/v2/training-record'
import { PrintButton } from '@/components/v2/manage/PrintButton'

const COMPANY = 'Gaitens Leisure Group Ltd'

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' })

const longDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })

/** Print rules: A4, white paper, page numbers in the margin. The shell's tab bar and sidebar already hide in print. */
const PRINT_CSS = `
@page {
  size: A4;
  margin: 14mm 14mm 16mm;
  @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt sans-serif; color: #6b6b6b; }
}
@media print {
  html, body, body.v2-page { background: #fff !important; color: #111 !important; }
}
`

function category(m: RecordModule) {
  return [m.category, m.site ? trainingVenueLabel(m.site) : null].filter(Boolean).join(' · ') || '—'
}

/** The module's description, printed under its row. */
function DescriptionRow({ module, cols }: { module: RecordModule; cols: number }) {
  return (
    <tr>
      <td />
      <td colSpan={cols - 1} className="pb-3 pr-2 text-[11px] leading-[1.5] text-[#555]">
        {module.summary ?? (
          <span className="italic text-[#999] print:hidden">
            No description yet. Add one in Edit training content and it will print here.
          </span>
        )}
      </td>
    </tr>
  )
}

/** Official training record for one person, built to print on A4. */
export default async function TrainingRecordPage({ params }: { params: { id: string } }) {
  await requireManager()
  const record = await getTrainingRecord(params.id)
  if (!record) notFound()
  const { person, completed, outstanding, applicable } = record

  const issued = new Date().toISOString()
  const reference = `TR-${person.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`
  const missingDescriptions = [...completed, ...outstanding].filter(m => !m.hasDescription).length

  const details: [string, string][] = [
    ['Employee', person.name],
    ['Role', ROLE_LABEL[person.role] ?? person.role],
    ['Venue', person.site ?? 'Not assigned'],
    ['Status', person.active ? 'Current employee' : 'Former employee'],
    ['On the staff app since', longDay(person.createdAt)],
    ['Required training completed', `${completed.length} of ${applicable} modules`],
  ]

  const th = 'border-b border-[#111] px-2 pb-1.5 text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-[#111]'
  const td = 'px-2 pt-2.5 align-top text-[12.5px] text-[#111]'

  return (
    <div className="min-h-dvh px-4 pb-16 pt-6 print:min-h-0 print:p-0 lg:px-8">
      {/* Raw HTML: as text children React escapes the quotes on the server, and hydration fails */}
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      {/* Screen-only toolbar */}
      <div className="mx-auto mb-5 flex max-w-[210mm] flex-col gap-3 print:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/manage/training/staff" className="flex items-center gap-1 text-sm font-medium text-gl-muted hover:text-gl-fg">
            <ChevronLeft className="size-4" />
            Training records
          </Link>
          <div className="flex items-center gap-2">
            <PrintButton label="Print" variant="secondary" />
            <a
              href={`/api/training/record/${person.id}/pdf`}
              download
              className="flex items-center gap-1.5 rounded-full bg-gl-fg px-4 py-2 text-[13px] font-semibold text-gl-ink hover:bg-white/90"
            >
              <Download className="size-4" />
              Download PDF
            </a>
          </div>
        </div>
        {missingDescriptions > 0 && (
          <p className="rounded-xl bg-gl-raised px-3.5 py-2.5 text-[13px] text-gl-muted">
            {missingDescriptions === 1 ? '1 module has' : `${missingDescriptions} modules have`} no description, so a short summary from the lesson is shown instead, or nothing if the lesson is empty.{' '}
            <Link href="/manage/training-content" className="font-semibold text-gl-fg underline underline-offset-2">
              Add descriptions
            </Link>
          </p>
        )}
      </div>

      {/* The document */}
      <article className="mx-auto max-w-[210mm] bg-white px-[14mm] py-[14mm] text-[#111] shadow-[0_10px_40px_rgba(0,0,0,0.45)] print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-end justify-between gap-6 border-b-2 border-[#111] pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#555]">{COMPANY}</p>
            <h1 className="mt-1 font-display text-[28px] font-bold uppercase leading-none tracking-[0.02em]">Staff Training Record</h1>
          </div>
          <dl className="shrink-0 text-right text-[11px] leading-[1.6] text-[#555]">
            <div>
              <dt className="inline">Issued </dt>
              <dd className="inline font-semibold text-[#111]">{longDay(issued)}</dd>
            </div>
            <div>
              <dt className="inline">Reference </dt>
              <dd className="inline font-semibold text-[#111]">{reference}</dd>
            </div>
          </dl>
        </header>

        <dl className="mt-5 grid grid-cols-3 gap-x-6 gap-y-3 border-b border-[#d9d9d9] pb-5">
          {details.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6b6b6b]">{k}</dt>
              <dd className="mt-0.5 text-[13.5px] font-semibold">{v}</dd>
            </div>
          ))}
        </dl>

        {outstanding.length > 0 && (
          <p className="mt-4 text-[12px] text-[#333]">
            {`${outstanding.length} required ${outstanding.length === 1 ? 'module is' : 'modules are'} still to be completed.`}
          </p>
        )}

        <section className="mt-6">
          <h2 className="mb-2 flex items-baseline justify-between font-display text-[15px] font-bold uppercase tracking-[0.06em]">
            Completed training
            <span className="font-sans text-[11px] font-medium normal-case tracking-normal text-[#6b6b6b]">{completed.length} modules</span>
          </h2>
          {completed.length === 0 ? (
            <p className="border-t border-[#111] pt-3 text-[12.5px] text-[#555]">No training modules completed yet.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${th} w-7`}>#</th>
                  <th className={th}>Module</th>
                  <th className={th}>Category</th>
                  <th className={`${th} whitespace-nowrap`}>Last completed</th>
                  <th className={th}>Quiz</th>
                </tr>
              </thead>
              {completed.map((m, i) => (
                <tbody key={m.id} className="break-inside-avoid border-b border-[#e3e3e3]">
                  <tr>
                    <td className={`${td} text-[#6b6b6b]`}>{i + 1}</td>
                    <td className={`${td} font-semibold`}>
                      {m.title}
                    </td>
                    <td className={`${td} text-[#333]`}>{category(m)}</td>
                    <td className={`${td} whitespace-nowrap`}>{day(m.completedAt)}</td>
                    <td className={`${td} whitespace-nowrap`}>{m.quiz ?? '—'}</td>
                  </tr>
                  <DescriptionRow module={m} cols={5} />
                </tbody>
              ))}
            </table>
          )}
        </section>

        {outstanding.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-2 flex items-baseline justify-between font-display text-[15px] font-bold uppercase tracking-[0.06em]">
              Required training not yet completed
              <span className="font-sans text-[11px] font-medium normal-case tracking-normal text-[#6b6b6b]">{outstanding.length} modules</span>
            </h2>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${th} w-7`}>#</th>
                  <th className={th}>Module</th>
                  <th className={th}>Category</th>
                </tr>
              </thead>
              {outstanding.map((m, i) => (
                <tbody key={m.id} className="break-inside-avoid border-b border-[#e3e3e3]">
                  <tr>
                    <td className={`${td} text-[#6b6b6b]`}>{i + 1}</td>
                    <td className={`${td} font-semibold`}>{m.title}</td>
                    <td className={`${td} text-[#333]`}>{category(m)}</td>
                  </tr>
                  <DescriptionRow module={m} cols={3} />
                </tbody>
              ))}
            </table>
          </section>
        )}

        <section className="mt-10 break-inside-avoid">
          <h2 className="mb-2 font-display text-[15px] font-bold uppercase tracking-[0.06em]">Declaration</h2>
          <p className="text-[12px] leading-[1.6] text-[#333]">
            I confirm that I have completed the training listed under Completed training on the dates shown, and that I
            understand its content and how it applies to my role.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-x-10 gap-y-8">
            {['Employee signature', 'Date', 'Manager name', 'Manager signature'].map(label => (
              <div key={label}>
                <div className="h-8 border-b border-[#111]" />
                <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6b6b6b]">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-10 border-t border-[#d9d9d9] pt-3 text-[10px] leading-[1.6] text-[#6b6b6b]">
          Produced from the {COMPANY} staff app on {longDay(issued)}. Lists training completed in the app.
          Confidential: contains personal information.
        </footer>
      </article>
    </div>
  )
}
