import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer'
import { trainingVenueLabel } from '@/lib/brick-breaker-training-quiz'
import { ROLE_LABEL } from '@/lib/v2/format'
import type { RecordModule, TrainingRecord } from '@/lib/v2/training-record'

/**
 * The training record as a downloadable A4 PDF (real text, not a screenshot).
 * Mirrors the on-screen document at /manage/training/staff/[id]; keep the two in step.
 */

export const COMPANY = 'Gaitens Leisure Group Ltd'

// Wrap whole words only: no hyphenated breaks like "COM-PLETED"
Font.registerHyphenationCallback(word => [word])

/** "12 Sep 2026" / "12 September 2026" (en-GB short months say "Sept") */
const fmt = (iso: string, month: 'short' | 'long') => {
  const long = new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
  return month === 'long' ? long : long.replace(/ (\w{3})\w* /, ' $1 ')
}

export const recordReference = (id: string) => `TR-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`

export const moduleCategory = (m: RecordModule) =>
  [m.category, m.site ? trainingVenueLabel(m.site) : null].filter(Boolean).join(' · ') || '—'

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
  note: { fontSize: 9, color: '#333333', marginTop: 10 },
  section: { marginTop: 18 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 5 },
  sectionTitle: { fontSize: 11.5, fontFamily: 'Helvetica-Bold', textTransform: 'uppercase', letterSpacing: 0.6 },
  sectionCount: { fontSize: 8, color: MUTED },
  thead: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: INK, paddingBottom: 4 },
  th: { fontSize: 7, fontFamily: 'Helvetica-Bold', letterSpacing: 0.6, textTransform: 'uppercase', paddingHorizontal: 4 },
  row: { borderBottomWidth: 0.5, borderBottomColor: RULE, paddingTop: 6, paddingBottom: 7 },
  cells: { flexDirection: 'row' },
  td: { fontSize: 9.5, paddingHorizontal: 4 },
  description: { fontSize: 8.5, color: SOFT, lineHeight: 1.45, marginTop: 3, paddingHorizontal: 4 },
  empty: { borderTopWidth: 0.75, borderTopColor: INK, paddingTop: 8, color: SOFT },
  declaration: { fontSize: 9, color: '#333333', lineHeight: 1.5 },
  signatures: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 },
  signature: { width: '50%', paddingRight: 24, marginTop: 14 },
  line: { height: 22, borderBottomWidth: 0.75, borderBottomColor: INK },
  footer: { marginTop: 22, borderTopWidth: 0.75, borderTopColor: '#d9d9d9', paddingTop: 6, fontSize: 7.5, color: MUTED, lineHeight: 1.5 },
  pageNumber: { position: 'absolute', bottom: 22, right: 40, fontSize: 7.5, color: MUTED },
})

/** Column widths: number, module, category, then the date/score columns */
const DONE_COLS = [18, '37%', '26%', 84, 34] as const
const TODO_COLS = [18, '45%', '50%'] as const
const col = (w: number | string, i: number, last: number) => ({ width: w, ...(i === last ? { flexGrow: 1 } : {}) })

function Description({ module, indent }: { module: RecordModule; indent: number }) {
  if (!module.summary) return null
  return <Text style={[s.description, { marginLeft: indent }]}>{module.summary}</Text>
}

function RecordPdf({ record, issued }: { record: TrainingRecord; issued: string }) {
  const { person, completed, outstanding, applicable } = record
  const details: [string, string][] = [
    ['Employee', person.name],
    ['Role', ROLE_LABEL[person.role] ?? person.role],
    ['Venue', person.site ?? 'Not assigned'],
    ['Status', person.active ? 'Current employee' : 'Former employee'],
    ['On the staff app since', fmt(person.createdAt, 'long')],
    ['Required training completed', `${completed.length} of ${applicable} modules`],
  ]

  return (
    <Document title={`Staff Training Record: ${person.name}`} author={COMPANY} creator={COMPANY} producer={COMPANY}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.company}>{COMPANY}</Text>
            <Text style={s.title}>Staff Training Record</Text>
          </View>
          <View>
            <Text style={s.meta}>
              Issued <Text style={s.metaValue}>{fmt(issued, 'long')}</Text>
            </Text>
            <Text style={s.meta}>
              Reference <Text style={s.metaValue}>{recordReference(person.id)}</Text>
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

        {outstanding.length > 0 && (
          <Text style={s.note}>
            {`${outstanding.length} required ${outstanding.length === 1 ? 'module is' : 'modules are'} still to be completed.`}
          </Text>
        )}

        <View style={s.section}>
          <View style={s.sectionHead} minPresenceAhead={60}>
            <Text style={s.sectionTitle}>Completed training</Text>
            <Text style={s.sectionCount}>{`${completed.length} modules`}</Text>
          </View>
          {completed.length === 0 ? (
            <Text style={s.empty}>No required training completed yet.</Text>
          ) : (
            <>
              <View style={s.thead}>
                {['#', 'Module', 'Category', 'Last completed', 'Quiz'].map((h, i) => (
                  <Text key={h} style={[s.th, col(DONE_COLS[i], i, DONE_COLS.length - 1)]}>
                    {h}
                  </Text>
                ))}
              </View>
              {completed.map((m, i) => (
                <View key={m.id} style={s.row} wrap={false}>
                  <View style={s.cells}>
                    <Text style={[s.td, col(DONE_COLS[0], 0, 4), { color: MUTED }]}>{i + 1}</Text>
                    <Text style={[s.td, col(DONE_COLS[1], 1, 4), { fontFamily: 'Helvetica-Bold' }]}>{m.title}</Text>
                    <Text style={[s.td, col(DONE_COLS[2], 2, 4), { color: '#333333' }]}>{moduleCategory(m)}</Text>
                    <Text style={[s.td, col(DONE_COLS[3], 3, 4)]}>{fmt(m.completedAt, 'short')}</Text>
                    <Text style={[s.td, col(DONE_COLS[4], 4, 4)]}>{m.quiz ?? '—'}</Text>
                  </View>
                  <Description module={m} indent={DONE_COLS[0]} />
                </View>
              ))}
            </>
          )}
        </View>

        {outstanding.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionHead} minPresenceAhead={60}>
              <Text style={s.sectionTitle}>Required training not yet completed</Text>
              <Text style={s.sectionCount}>{`${outstanding.length} modules`}</Text>
            </View>
            <View style={s.thead}>
              {['#', 'Module', 'Category'].map((h, i) => (
                <Text key={h} style={[s.th, col(TODO_COLS[i], i, TODO_COLS.length - 1)]}>
                  {h}
                </Text>
              ))}
            </View>
            {outstanding.map((m, i) => (
              <View key={m.id} style={s.row} wrap={false}>
                <View style={s.cells}>
                  <Text style={[s.td, col(TODO_COLS[0], 0, 2), { color: MUTED }]}>{i + 1}</Text>
                  <Text style={[s.td, col(TODO_COLS[1], 1, 2), { fontFamily: 'Helvetica-Bold' }]}>{m.title}</Text>
                  <Text style={[s.td, col(TODO_COLS[2], 2, 2), { color: '#333333' }]}>{moduleCategory(m)}</Text>
                </View>
                <Description module={m} indent={TODO_COLS[0]} />
              </View>
            ))}
          </View>
        )}

        <View style={[s.section, { marginTop: 26 }]} wrap={false}>
          <Text style={[s.sectionTitle, { marginBottom: 5 }]}>Declaration</Text>
          <Text style={s.declaration}>
            I confirm that I have completed the training listed under Completed training on the dates shown, and that I
            understand its content and how it applies to my role.
          </Text>
          <View style={s.signatures}>
            {['Employee signature', 'Date', 'Manager name', 'Manager signature'].map(label => (
              <View key={label} style={s.signature}>
                <View style={s.line} />
                <Text style={[s.label, { marginTop: 4 }]}>{label}</Text>
              </View>
            ))}
          </View>
          <Text style={s.footer}>
            {`Produced from the ${COMPANY} staff app on ${fmt(issued, 'long')}. Lists required training completed in the app. Confidential: contains personal information.`}
          </Text>
        </View>

        <Text style={s.pageNumber} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

export function renderTrainingRecordPdf(record: TrainingRecord, issued = new Date().toISOString()) {
  return renderToBuffer(<RecordPdf record={record} issued={issued} />)
}
