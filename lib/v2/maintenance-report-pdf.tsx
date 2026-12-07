import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer'
import { COMPANY } from '@/lib/v2/training-record-pdf'
import type { MaintenanceReport } from '@/lib/v2/maintenance-report'

/**
 * The maintenance log for one venue (or all) as a downloadable A4 PDF.
 * Same look as the training record PDF (lib/v2/training-record-pdf.tsx).
 */

Font.registerHyphenationCallback(word => [word])

const TZ = 'Europe/London'
const dayLabel = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })
const shortDate = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })
const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ })

export const venueTitle = (venue: MaintenanceReport['filter']['venue']) => (venue === 'All' ? 'All venues' : venue === 'Other' ? 'Other locations' : venue)

export function periodLabel(report: MaintenanceReport) {
  const { from, to } = report.filter
  const first = report.days[0]?.date
  const last = report.days.at(-1)?.date
  if (!from && !to) return first && last ? `All time (${shortDate(first)} – ${shortDate(last)})` : 'All time'
  if (from && to) return `${shortDate(from)} – ${shortDate(to)}`
  return from ? `From ${shortDate(from)}` : `Up to ${shortDate(to!)}`
}

const INK = '#111111'
const MUTED = '#6b6b6b'
const SOFT = '#555555'
const RULE = '#e3e3e3'

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 52, paddingHorizontal: 40, fontFamily: 'Helvetica', fontSize: 9.5, color: INK },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 1.5, borderBottomColor: INK, paddingBottom: 10 },
  company: { fontSize: 7.5, fontFamily: 'Helvetica-Bold', letterSpacing: 1.4, color: SOFT, textTransform: 'uppercase' },
  title: { fontSize: 22, fontFamily: 'Helvetica-Bold', textTransform: 'uppercase', marginTop: 4, letterSpacing: 0.4 },
  meta: { fontSize: 8, color: SOFT, textAlign: 'right', lineHeight: 1.5 },
  metaValue: { fontFamily: 'Helvetica-Bold', color: INK },
  details: { flexDirection: 'row', flexWrap: 'wrap', borderBottomWidth: 0.75, borderBottomColor: '#d9d9d9', paddingVertical: 12 },
  detail: { width: '33.33%', paddingRight: 12, marginBottom: 8 },
  label: { fontSize: 7, fontFamily: 'Helvetica-Bold', letterSpacing: 0.6, color: MUTED, textTransform: 'uppercase' },
  value: { fontSize: 10.5, fontFamily: 'Helvetica-Bold', marginTop: 2 },
  section: { marginTop: 18 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 5 },
  sectionTitle: { fontSize: 11.5, fontFamily: 'Helvetica-Bold', textTransform: 'uppercase', letterSpacing: 0.6 },
  sectionCount: { fontSize: 8, color: MUTED },
  thead: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: INK, paddingBottom: 4 },
  th: { fontSize: 7, fontFamily: 'Helvetica-Bold', letterSpacing: 0.6, textTransform: 'uppercase', paddingHorizontal: 4 },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: RULE, paddingTop: 6, paddingBottom: 7 },
  td: { fontSize: 9.5, paddingHorizontal: 4 },
  jobRow: { flexDirection: 'row', marginBottom: 2.5 },
  bullet: { width: 10, fontSize: 9.5, lineHeight: 1.35 },
  job: { flexGrow: 1, flexShrink: 1, flexBasis: 0, fontSize: 9.5, lineHeight: 1.35 },
  tag: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: SOFT, letterSpacing: 0.5, textTransform: 'uppercase' },
  empty: { borderTopWidth: 0.75, borderTopColor: INK, paddingTop: 8, color: SOFT },
  footer: { marginTop: 22, borderTopWidth: 0.75, borderTopColor: '#d9d9d9', paddingTop: 6, fontSize: 7.5, color: MUTED, lineHeight: 1.5 },
  pageNumber: { position: 'absolute', bottom: 22, right: 40, fontSize: 7.5, color: MUTED },
})

/** #, date, work done (grows), logged by */
const COLS = [18, 92, 0, 80]
const col = (i: number) => (i === 2 ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : { width: COLS[i] })

function ReportPdf({ report, issued }: { report: MaintenanceReport; issued: string }) {
  const { days, filter } = report
  const allVenues = filter.venue === 'All'
  const place = venueTitle(filter.venue)
  const details: [string, string][] = [
    ['Venue', place],
    ['Period covered', periodLabel(report)],
    ['Days with work', String(new Set(days.map(d => d.date)).size)],
    ['Jobs logged', String(report.jobCount)],
    ['Carried out by', report.people.join(', ') || '—'],
    ['Source', 'Maintenance shift notes'],
  ]

  return (
    <Document title={`Maintenance Log: ${place}`} author={COMPANY} creator={COMPANY} producer={COMPANY}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.company}>{COMPANY}</Text>
            <Text style={s.title}>{allVenues || filter.venue === 'Other' ? 'Maintenance Log' : `${place} Maintenance Log`}</Text>
          </View>
          <View>
            <Text style={s.meta}>
              Issued <Text style={s.metaValue}>{longDate(issued)}</Text>
            </Text>
            <Text style={s.meta}>
              Venue <Text style={s.metaValue}>{place}</Text>
            </Text>
          </View>
        </View>

        <View style={s.details}>
          {details.map(([k, v]) => (
            <View key={k} style={s.detail}>
              <Text style={s.label}>{k}</Text>
              <Text style={s.value}>{v}</Text>
            </View>
          ))}
        </View>

        <View style={s.section}>
          <View style={s.sectionHead} minPresenceAhead={60}>
            <Text style={s.sectionTitle}>{allVenues ? 'Work carried out' : `Work carried out at ${place}`}</Text>
            <Text style={s.sectionCount}>{`${days.length} ${days.length === 1 ? 'shift' : 'shifts'}`}</Text>
          </View>
          {days.length === 0 ? (
            <Text style={s.empty}>No maintenance logged for this venue in this period.</Text>
          ) : (
            <>
              <View style={s.thead} fixed>
                {['#', 'Date', 'Work done', 'Logged by'].map((h, i) => (
                  <Text key={h} style={[s.th, col(i)]}>
                    {h}
                  </Text>
                ))}
              </View>
              {days.map((d, i) => (
                <View key={d.shiftId} style={s.row} wrap={false}>
                  <Text style={[s.td, col(0), { color: MUTED }]}>{i + 1}</Text>
                  <Text style={[s.td, col(1), { fontFamily: 'Helvetica-Bold' }]}>{dayLabel(d.date)}</Text>
                  <View style={[col(2), { paddingHorizontal: 4 }]}>
                    {d.jobs.map((j, k) => (
                      <View key={k} style={s.jobRow}>
                        <Text style={s.bullet}>•</Text>
                        <Text style={s.job}>
                          {allVenues && j.venues.length > 0 && <Text style={s.tag}>{`${j.venues.join(' / ')}   `}</Text>}
                          {j.text}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <Text style={[s.td, col(3), { color: '#333333' }]}>{d.by}</Text>
                </View>
              ))}
            </>
          )}
        </View>

        <Text style={s.footer}>
          {`Produced from the ${COMPANY} staff app on ${longDate(issued)}. Taken from maintenance clock-out notes as written by staff; dates are the day of the shift.`}
        </Text>

        <Text style={s.pageNumber} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

export function renderMaintenanceReportPdf(report: MaintenanceReport, issued = new Date().toISOString()) {
  return renderToBuffer(<ReportPdf report={report} issued={issued} />)
}
