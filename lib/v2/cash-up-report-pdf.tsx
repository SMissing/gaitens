import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer'
import { COMPANY } from '@/lib/v2/training-record-pdf'
import { DENOMINATIONS, VENUE_LABEL, VERDICT_LABEL, cashUpReference, formatPence, shortDay, stockLineValue, venueDayProgress, type Venue } from '@/lib/v2/cash-up'
import type { CashUpReport } from '@/lib/v2/cash-up-data'

/**
 * The cash-up report for one venue (or all) and a period, as an official A4 PDF.
 * Same look as the training record and maintenance log PDFs.
 */

Font.registerHyphenationCallback(word => [word])

const TZ = 'Europe/London'
const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ })
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
const dayLabel = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ })

/** The PDF's built-in Helvetica has no true minus sign, so money uses a plain hyphen */
const money = (p: number, signed = false) => formatPence(p, { signed }).replace('−', '-')

export const venueName = (venue: Venue | 'all') => (venue === 'all' ? 'All venues' : VENUE_LABEL[venue])

export const cashUpReportFilename = (r: CashUpReport) => `Cash-up report - ${venueName(r.venue)} - ${r.from} to ${r.to}.pdf`

const INK = '#111111'
const MUTED = '#6b6b6b'
const SOFT = '#555555'
const RULE = '#e3e3e3'
const VERDICT_COLOUR = { ok: '#1d7a46', off: '#a86a00', problem: '#b3261e' } as const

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
  verdictBox: { marginTop: 14, borderWidth: 1.25, borderRadius: 3, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  verdictText: { fontSize: 16, fontFamily: 'Helvetica-Bold', textTransform: 'uppercase', letterSpacing: 0.5 },
  verdictNote: { fontSize: 8, color: SOFT, marginTop: 3, maxWidth: 260, lineHeight: 1.4 },
  figures: { flexDirection: 'row', gap: 16 },
  figure: { alignItems: 'flex-end' },
  figureValue: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginTop: 2 },
  section: { marginTop: 18 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 5 },
  sectionTitle: { fontSize: 11.5, fontFamily: 'Helvetica-Bold', textTransform: 'uppercase', letterSpacing: 0.6 },
  sectionCount: { fontSize: 8, color: MUTED },
  thead: { flexDirection: 'row', borderBottomWidth: 0.75, borderBottomColor: INK, paddingBottom: 4 },
  th: { fontSize: 6.5, fontFamily: 'Helvetica-Bold', letterSpacing: 0.4, textTransform: 'uppercase', paddingHorizontal: 3 },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: RULE, paddingTop: 5, paddingBottom: 6 },
  totalRow: { flexDirection: 'row', borderTopWidth: 0.75, borderTopColor: INK, paddingTop: 5 },
  td: { fontSize: 8.5, paddingHorizontal: 3 },
  num: { textAlign: 'right' },
  bold: { fontFamily: 'Helvetica-Bold' },
  block: { borderWidth: 0.75, borderColor: '#d9d9d9', borderRadius: 3, padding: 9, marginBottom: 8 },
  blockHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  blockTitle: { fontSize: 9.5, fontFamily: 'Helvetica-Bold' },
  blockCols: { flexDirection: 'row', gap: 14 },
  blockCol: { flexGrow: 1, flexBasis: 0 },
  line: { flexDirection: 'row', justifyContent: 'space-between', fontSize: 8.5, paddingVertical: 1.2 },
  sub: { fontSize: 7, fontFamily: 'Helvetica-Bold', letterSpacing: 0.5, color: MUTED, textTransform: 'uppercase', marginBottom: 3, marginTop: 2 },
  empty: { borderTopWidth: 0.75, borderTopColor: INK, paddingTop: 8, color: SOFT },
  declaration: { fontSize: 9, color: '#333333', lineHeight: 1.5 },
  signatures: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  signature: { width: '50%', paddingRight: 24, marginTop: 14 },
  sigLine: { height: 22, borderBottomWidth: 0.75, borderBottomColor: INK },
  footer: { marginTop: 22, borderTopWidth: 0.75, borderTopColor: '#d9d9d9', paddingTop: 6, fontSize: 7.5, color: MUTED, lineHeight: 1.5 },
  pageNumber: { position: 'absolute', bottom: 22, right: 40, fontSize: 7.5, color: MUTED },
})

/** Date, venue, tills in, tills' cash, cash taken, card taken, up/down */
const CU_COLS = [60, 0, 56, 74, 74, 74, 66]
const cuCol = (i: number) => (CU_COLS[i] === 0 ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : { width: CU_COLS[i] })
/** Item, qty, unit price, value, note */
const ST_COLS = [140, 50, 66, 66, 0]
const stCol = (i: number) => (ST_COLS[i] === 0 ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : { width: ST_COLS[i] })

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={[s.line, bold ? s.bold : {}]}>
      <Text>{label}</Text>
      <Text>{value}</Text>
    </View>
  )
}

function ReportPdf({ report, issued, by }: { report: CashUpReport; issued: string; by: string }) {
  const { totals, cashUps, days, stock, limits } = report
  const place = venueName(report.venue)
  const allVenues = report.venue === 'all'
  const period = report.from === report.to ? shortDay(report.from) : `${shortDay(report.from)} – ${shortDay(report.to)}`
  const colour = VERDICT_COLOUR[totals.verdict]
  const details: [string, string][] = [
    ['Venue', place],
    ['Period covered', period],
    ['Tills counted', String(cashUps.length)],
    ['Cash taken', money(totals.cashTakenPence)],
    ['Card taken', money(totals.cardTakenPence)],
    ['Cash counted', money(totals.countedPence)],
  ]

  return (
    <Document title={`Cash-up report: ${place}`} author={COMPANY} creator={COMPANY} producer={COMPANY}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.company}>{COMPANY}</Text>
            <Text style={s.title}>{allVenues ? 'Cash-up Report' : `${place} Cash-up Report`}</Text>
          </View>
          <View>
            <Text style={s.meta}>
              Reference <Text style={s.metaValue}>{cashUpReference(report.venue, report.from, report.to)}</Text>
            </Text>
            <Text style={s.meta}>
              Issued <Text style={s.metaValue}>{`${longDate(issued)}, ${time(issued)}`}</Text>
            </Text>
            <Text style={s.meta}>
              By <Text style={s.metaValue}>{by}</Text>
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

        <View style={[s.verdictBox, { borderColor: colour }]} wrap={false}>
          <View>
            <Text style={s.label}>Verdict</Text>
            <Text style={[s.verdictText, { color: colour }]}>{VERDICT_LABEL[totals.verdict]}</Text>
            <Text style={s.verdictNote}>
              {`Cash and stock together within ${money(limits.okPence)} either way makes sense; within ${money(limits.offPence)} is a bit off; more than that is a problem.`}
            </Text>
          </View>
          <View style={s.figures}>
            {[
              ['Cash', totals.cashDifferencePence],
              ['Stock', totals.stockDifferencePence],
              ['Overall', totals.overallPence],
            ].map(([k, v]) => (
              <View key={k as string} style={s.figure}>
                <Text style={s.label}>{k as string}</Text>
                <Text style={s.figureValue}>{money(v as number, true)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.section}>
          <View style={s.sectionHead} minPresenceAhead={60}>
            <Text style={s.sectionTitle}>Cash ups</Text>
            <Text style={s.sectionCount}>+ up / - down</Text>
          </View>
          {days.length === 0 ? (
            <Text style={s.empty}>No cash ups in this period.</Text>
          ) : (
            <>
              <View style={s.thead} fixed>
                {['Date', 'Venue', 'Tills in', 'Tills’ cash', 'Cash taken', 'Card taken', 'Up/down'].map((h, i) => (
                  <Text key={h} style={[s.th, cuCol(i), i >= 2 ? s.num : {}]}>
                    {h.replace('’', "'")}
                  </Text>
                ))}
              </View>
              {days.map(d => {
                const progress = venueDayProgress(d, report.activeTills[d.venue] ?? [])
                return (
                  <View key={`${d.tradingDate}|${d.venue}`} style={s.row} wrap={false}>
                    <Text style={[s.td, cuCol(0), s.bold]}>{dayLabel(d.tradingDate)}</Text>
                    <Text style={[s.td, cuCol(1)]}>{VENUE_LABEL[d.venue]}</Text>
                    <Text style={[s.td, cuCol(2), s.num]}>{`${progress.tillsIn} of ${progress.tillsTotal}`}</Text>
                    <Text style={[s.td, cuCol(3), s.num]}>{money(d.tillsCashPence)}</Text>
                    <Text style={[s.td, cuCol(4), s.num]}>{d.takings ? money(d.takings.cashPence) : 'Not in'}</Text>
                    <Text style={[s.td, cuCol(5), s.num]}>{d.takings ? money(d.takings.cardPence) : 'Not in'}</Text>
                    <Text style={[s.td, cuCol(6), s.num, s.bold]}>{d.differencePence == null ? '-' : money(d.differencePence, true)}</Text>
                  </View>
                )
              })}
              <View style={s.totalRow} wrap={false}>
                <Text style={[s.td, cuCol(0), s.bold]}>Total</Text>
                <Text style={[s.td, cuCol(1)]} />
                <Text style={[s.td, cuCol(2)]} />
                <Text style={[s.td, cuCol(3), s.num, s.bold]}>{money(days.reduce((t, d) => t + d.tillsCashPence, 0))}</Text>
                <Text style={[s.td, cuCol(4), s.num, s.bold]}>{money(totals.cashTakenPence)}</Text>
                <Text style={[s.td, cuCol(5), s.num, s.bold]}>{money(totals.cardTakenPence)}</Text>
                <Text style={[s.td, cuCol(6), s.num, s.bold]}>{money(totals.cashDifferencePence, true)}</Text>
              </View>
              {totals.missingTakings > 0 && (
                <Text style={{ fontSize: 7.5, color: SOFT, marginTop: 4 }}>
                  {`${totals.missingTakings} venue ${totals.missingTakings === 1 ? 'day has' : 'days have'} no cash taken recorded and ${totals.missingTakings === 1 ? 'is' : 'are'} left out of the up/down.`}
                </Text>
              )}
            </>
          )}
        </View>

        <View style={s.section}>
          <View style={s.sectionHead} minPresenceAhead={60}>
            <Text style={s.sectionTitle}>Stock up / down</Text>
            <Text style={s.sectionCount}>Rough prices</Text>
          </View>
          {stock.lines.length === 0 ? (
            <Text style={s.empty}>No stock differences recorded for this period.</Text>
          ) : (
            <>
              <View style={s.thead}>
                {['Item', 'Qty', 'Unit price', 'Value', 'Note'].map((h, i) => (
                  <Text key={h} style={[s.th, stCol(i), i >= 1 && i <= 3 ? s.num : {}]}>
                    {h}
                  </Text>
                ))}
              </View>
              {stock.lines.map((l, i) => (
                <View key={i} style={s.row} wrap={false}>
                  <Text style={[s.td, stCol(0), s.bold]}>{l.item}</Text>
                  <Text style={[s.td, stCol(1), s.num]}>{l.quantity > 0 ? `+${l.quantity}` : String(l.quantity)}</Text>
                  <Text style={[s.td, stCol(2), s.num]}>{money(l.unitPricePence)}</Text>
                  <Text style={[s.td, stCol(3), s.num, s.bold]}>{money(stockLineValue(l), true)}</Text>
                  <Text style={[s.td, stCol(4), { color: SOFT }]}>{l.note ?? ''}</Text>
                </View>
              ))}
              <View style={s.totalRow}>
                <Text style={[s.td, stCol(0), s.bold]}>Total</Text>
                <Text style={[s.td, stCol(1)]} />
                <Text style={[s.td, stCol(2)]} />
                <Text style={[s.td, stCol(3), s.num, s.bold]}>{money(totals.stockDifferencePence, true)}</Text>
                <Text style={[s.td, stCol(4)]} />
              </View>
            </>
          )}
        </View>

        {cashUps.length > 0 && (
          <View style={s.section} break={cashUps.length > 6}>
            <View style={s.sectionHead} minPresenceAhead={80}>
              <Text style={s.sectionTitle}>Breakdown</Text>
              <Text style={s.sectionCount}>{`${cashUps.length} ${cashUps.length === 1 ? 'cash up' : 'cash ups'}`}</Text>
            </View>
            {cashUps.map(c => {
              const receipts = c.lines.filter(l => l.kind === 'receipt')
              const payouts = c.lines.filter(l => l.kind === 'payout')
              const counts = DENOMINATIONS.filter(d => (c.denominations[d.key] ?? 0) > 0)
              return (
                <View key={c.id} style={s.block} wrap={false}>
                  <View style={s.blockHead}>
                    <Text style={s.blockTitle}>{`${dayLabel(c.tradingDate)} · ${VENUE_LABEL[c.venue as Venue]} · ${c.tillName}`}</Text>
                    <Text style={s.blockTitle}>{money(c.differencePence)}</Text>
                  </View>
                  <View style={s.blockCols}>
                    <View style={s.blockCol}>
                      <Text style={s.sub}>Coins & notes</Text>
                      {counts.length === 0 ? <Text style={{ fontSize: 8.5, color: SOFT }}>None counted</Text> : counts.map(d => <Line key={d.key} label={`${c.denominations[d.key]} × ${d.label}`} value={money((c.denominations[d.key] ?? 0) * d.pence)} />)}
                      <Line label="Counted" value={money(c.countedPence)} bold />
                    </View>
                    <View style={s.blockCol}>
                      <Text style={s.sub}>Receipts</Text>
                      {receipts.length === 0 ? <Text style={{ fontSize: 8.5, color: SOFT }}>None</Text> : receipts.map(l => <Line key={l.id} label={l.note || 'Receipt'} value={money(l.amountPence)} />)}
                      <Text style={s.sub}>Other cash out</Text>
                      {payouts.length === 0 ? <Text style={{ fontSize: 8.5, color: SOFT }}>None</Text> : payouts.map(l => <Line key={l.id} label={l.note ?? ''} value={money(l.amountPence)} />)}
                    </View>
                    <View style={s.blockCol}>
                      <Text style={s.sub}>The sum</Text>
                      <Line label="Counted" value={money(c.countedPence)} />
                      <Line label="+ Receipts" value={money(c.receiptsPence)} />
                      <Line label="+ Cash out" value={money(c.payoutsPence)} />
                      <Line label="- Float" value={money(c.floatPence)} />
                      <Line label="Cash from till" value={money(c.differencePence)} bold />
                      <Text style={{ fontSize: 7, color: MUTED, marginTop: 3 }}>
                        {`Counted by ${c.createdByName}${c.updatedAt ? `; corrected ${longDate(c.updatedAt)}` : ''}`}
                      </Text>
                    </View>
                  </View>
                </View>
              )
            })}
          </View>
        )}

        <View style={s.section} wrap={false}>
          <Text style={[s.sectionTitle, { marginBottom: 6 }]}>Declaration</Text>
          <Text style={s.declaration}>
            I confirm the figures above are a true record of the cash ups for this venue and period, and that any difference has been looked into.
          </Text>
          <View style={s.signatures}>
            {['Prepared by (name)', 'Signature', 'Checked by (name)', 'Signature', 'Date', 'Date'].map((label, i) => (
              <View key={i} style={s.signature}>
                <View style={s.sigLine} />
                <Text style={[s.label, { marginTop: 3 }]}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={s.footer}>
          {`Produced from the ${COMPANY} staff app on ${longDate(issued)}. Tills are counted by staff on the night. Each till's cash = cash counted + receipts + other cash out - float; a venue's up/down for a day = its tills' cash - the venue's cash taken. Stock values are rough.`}
        </Text>

        <Text style={s.pageNumber} fixed render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

export function renderCashUpReportPdf(report: CashUpReport, by: string, issued = new Date().toISOString()) {
  return renderToBuffer(<ReportPdf report={report} issued={issued} by={by} />)
}
