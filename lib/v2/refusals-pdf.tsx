import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer'
import { COMPANY } from '@/lib/v2/training-record-pdf'
import { ITEM_LABEL, REASON_LONG, REFUSAL_VENUES, TZ } from '@/lib/v2/refusals'
import type { RefusalSummary } from '@/lib/v2/refusals-data'

/**
 * The refusals log as an A4 PDF for a licensing visit (Manage · Refusals · Export).
 * Same look as the maintenance log PDF (lib/v2/maintenance-report-pdf.tsx).
 */

Font.registerHyphenationCallback(word => [word])

const shortDate = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })
const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ })
const when = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })}  ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ })}`
}

function periodLabel({ filter, refusals }: RefusalSummary) {
  const { from, to } = filter
  if (!from && !to) {
    const first = refusals.at(-1)?.refusedAt
    const last = refusals[0]?.refusedAt
    return first && last ? `All time (${longDate(first)} – ${longDate(last)})` : 'All time'
  }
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
  td: { fontSize: 9, paddingHorizontal: 4, lineHeight: 1.35 },
  empty: { borderTopWidth: 0.75, borderTopColor: INK, paddingTop: 8, color: SOFT },
  footer: { marginTop: 22, borderTopWidth: 0.75, borderTopColor: '#d9d9d9', paddingTop: 6, fontSize: 7.5, color: MUTED, lineHeight: 1.5 },
  pageNumber: { position: 'absolute', bottom: 22, right: 40, fontSize: 7.5, color: MUTED },
})

/** #, when, venue, reason, item, description (grows), logged by */
const COLS = [18, 108, 56, 92, 46, 0, 72]
const col = (i: number) => (COLS[i] === 0 ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : { width: COLS[i] })
const HEADS = ['#', 'Date and time', 'Venue', 'Reason', 'Item', 'Description', 'Logged by']

function RefusalsPdf({ summary, issued }: { summary: RefusalSummary; issued: string }) {
  const { refusals, filter, byVenue, byReason } = summary
  const place = filter.venue === 'All' ? 'All venues' : filter.venue
  const details: [string, string][] = [
    ['Venue', place],
    ['Period covered', periodLabel(summary)],
    ['Refusals logged', String(refusals.length)],
    ...(filter.venue === 'All' ? [['By venue', REFUSAL_VENUES.map(v => `${v} ${byVenue[v]}`).join(', ')] as [string, string]] : []),
    ['By reason', byReason.map(r => `${REASON_LONG[r.reason]} ${r.count}`).join(', ') || '—'],
  ]

  return (
    <Document title={`Refusals Log: ${place}`} author={COMPANY} creator={COMPANY} producer={COMPANY}>
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.company}>{COMPANY}</Text>
            <Text style={s.title}>{filter.venue === 'All' ? 'Refusals Log' : `${place} Refusals Log`}</Text>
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
            <Text style={s.sectionTitle}>Refusals</Text>
            <Text style={s.sectionCount}>{`${refusals.length} ${refusals.length === 1 ? 'refusal' : 'refusals'}, newest first`}</Text>
          </View>
          {refusals.length === 0 ? (
            <Text style={s.empty}>No refusals logged for this venue in this period.</Text>
          ) : (
            <>
              <View style={s.thead} fixed>
                {HEADS.map((h, i) => (
                  <Text key={h} style={[s.th, col(i)]}>
                    {h}
                  </Text>
                ))}
              </View>
              {refusals.map((r, i) => (
                <View key={r.id} style={s.row} wrap={false}>
                  <Text style={[s.td, col(0), { color: MUTED }]}>{i + 1}</Text>
                  <Text style={[s.td, col(1), { fontFamily: 'Helvetica-Bold' }]}>{when(r.refusedAt)}</Text>
                  <Text style={[s.td, col(2)]}>{r.venue}</Text>
                  <Text style={[s.td, col(3)]}>{REASON_LONG[r.reason]}</Text>
                  <Text style={[s.td, col(4)]}>{ITEM_LABEL[r.item]}</Text>
                  <Text style={[s.td, col(5), { color: '#333333' }]}>{r.description || '—'}</Text>
                  <Text style={[s.td, col(6), { color: '#333333' }]}>{r.loggedByName}</Text>
                </View>
              ))}
            </>
          )}
        </View>

        <Text style={s.footer}>
          {`Produced from the ${COMPANY} staff app on ${longDate(issued)}. Each refusal was logged by a member of staff at the time; descriptions record appearance only. Times are UK time.`}
        </Text>

        <Text style={s.pageNumber} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

export function renderRefusalsPdf(summary: RefusalSummary, issued = new Date().toISOString()) {
  return renderToBuffer(<RefusalsPdf summary={summary} issued={issued} />)
}
