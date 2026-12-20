import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  bagValueToCount,
  canCashUpVenue,
  cashUpReference,
  cashUpVenuesFor,
  countedPence,
  formatPence,
  isDateKey,
  londonToday,
  longDay,
  parseCount,
  parsePence,
  quickRange,
  reportTotals,
  tillCashPence,
  venueDayProgress,
  venueDays,
  stockLineValue,
  verdictFor,
  isOwnEarlierSend,
} from './cash-up'

test('parsePence', () => {
  assert.equal(parsePence('12.5'), 1250)
  assert.equal(parsePence('£12.50'), 1250)
  assert.equal(parsePence('12,50'), 1250)
  assert.equal(parsePence(' 7 '), 700)
  assert.equal(parsePence('0.05'), 5)
  for (const bad of ['-3', '1e3', '12.345', '', 'abc', '£']) assert.equal(parsePence(bad), null, bad)
})

test('countedPence', () => {
  assert.equal(countedPence({ '1p': 3, '50p': 2, '£20': 4 }), 3 + 100 + 8000)
  assert.equal(countedPence({}), 0)
})

test('bagValueToCount', () => {
  assert.equal(bagValueToCount('10p', 500), 50)
  assert.equal(bagValueToCount('10p', 105), null)
  assert.equal(bagValueToCount('£2', 2000), 10)
})

test('tillCashPence: receipts and payouts count as cash the till took', () => {
  const i = { floatPence: 10000, counts: { '£20': 10 } as const, receipts: [1250], payouts: [750] }
  assert.equal(tillCashPence(i), 12000)
  assert.equal(tillCashPence({ ...i, counts: {} }), -8000)
})

test('verdictFor', () => {
  assert.equal(verdictFor(0), 'ok')
  assert.equal(verdictFor(-500), 'ok')
  assert.equal(verdictFor(501), 'off')
  assert.equal(verdictFor(-2500), 'off')
  assert.equal(verdictFor(2501), 'problem')
  assert.equal(verdictFor(900, { okPence: 1000, offPence: 3000 }), 'ok')
})

test('longDay and londonToday', () => {
  assert.equal(longDay('2026-12-08'), 'Tuesday 8 December')
  assert.equal(londonToday(new Date('2026-07-09T23:30:00Z')), '2026-07-10') // BST
  assert.equal(londonToday(new Date('2026-12-09T23:30:00Z')), '2026-12-09')
})

test('canCashUpVenue', () => {
  assert.equal(canCashUpVenue({ role: 'manager' }, 'spirits'), true)
  assert.equal(canCashUpVenue({ role: 'admin', cashUpVenues: [] }, 'garrison'), true)
  assert.equal(canCashUpVenue({ role: 'staff', cashUpVenues: ['garrison'] }, 'garrison'), true)
  assert.equal(canCashUpVenue({ role: 'staff', cashUpVenues: ['garrison'] }, 'spirits'), false)
  assert.equal(canCashUpVenue({ role: 'staff', cashUpVenues: null }, 'garrison'), false)
  assert.equal(canCashUpVenue({ role: 'maintenance', cashUpVenues: ['bassment'] }, 'bassment'), true)
  assert.deepEqual(cashUpVenuesFor({ role: 'staff', cashUpVenues: ['spirits', 'nonsense'] }), ['spirits'])
  assert.deepEqual(cashUpVenuesFor({ role: 'admin' }), ['garrison', 'spirits', 'bassment'])
})

test('formatPence', () => {
  assert.equal(formatPence(1250), '£12.50')
  assert.equal(formatPence(-300, { signed: true }), '−£3.00')
  assert.equal(formatPence(300, { signed: true }), '+£3.00')
  assert.equal(formatPence(0, { signed: true }), '£0.00')
  assert.equal(formatPence(123456), '£1,234.56')
})

const cu = (venue: string, tradingDate: string, tillId: string, differencePence: number) => ({
  venue,
  tradingDate,
  tillId,
  countedPence: 10000,
  receiptsPence: 100,
  payoutsPence: 50,
  floatPence: 5000,
  differencePence,
})
const tk = (venue: string, tradingDate: string, cashPence: number) => ({ venue, tradingDate, cashPence, cardPence: 30000 })

test('venueDays: tills add up against the venue’s Cash taken', () => {
  const days = venueDays(
    [cu('spirits', '2026-12-08', 'a', 4000), cu('garrison', '2026-12-08', 'b', 6000), cu('garrison', '2026-12-08', 'c', 3500)],
    [tk('garrison', '2026-12-08', 10000), tk('bassment', '2026-12-07', 2000)]
  )
  assert.deepEqual(
    days.map(d => [d.tradingDate, d.venue, d.tills.length, d.tillsCashPence, d.differencePence]),
    [
      ['2026-12-07', 'bassment', 0, 0, -2000],
      ['2026-12-08', 'garrison', 2, 9500, -500],
      ['2026-12-08', 'spirits', 1, 4000, null],
    ]
  )
})

test('venueDayProgress: a result only once every active till is in', () => {
  const [day] = venueDays([cu('garrison', '2026-12-08', 'a', 6000), cu('garrison', '2026-12-08', 'old', 100)], [tk('garrison', '2026-12-08', 6000)])
  assert.deepEqual(venueDayProgress(day, ['a', 'b']), { tillsIn: 1, tillsTotal: 2, differencePence: null })
  assert.deepEqual(venueDayProgress(day, ['a']), { tillsIn: 1, tillsTotal: 1, differencePence: 100 })
})

test('reportTotals: cash and stock shown apart and together', () => {
  const days = venueDays(
    [cu('garrison', '2026-12-08', 'a', 5300), cu('spirits', '2026-12-08', 'b', 4000), cu('bassment', '2026-12-08', 'c', 1)],
    [tk('garrison', '2026-12-08', 5000), tk('spirits', '2026-12-08', 5000)]
  )
  const t = reportTotals(days, [{ quantity: -2, unitPricePence: 450 }])
  assert.equal(t.cashDifferencePence, -700)
  assert.equal(t.stockDifferencePence, -900)
  assert.equal(t.overallPence, -1600)
  assert.equal(t.verdict, 'off')
  assert.equal(t.countedPence, 30000)
  assert.equal(t.tillsCashPence, 9301)
  assert.equal(t.cashTakenPence, 10000)
  assert.equal(t.cardTakenPence, 60000)
  assert.equal(t.missingTakings, 1)
})

test('reportTotals: nothing in range makes sense', () => {
  const t = reportTotals([], [])
  assert.equal(t.overallPence, 0)
  assert.equal(t.verdict, 'ok')
})

test('stockLineValue rounds fractional quantities to the penny', () => {
  assert.equal(stockLineValue({ quantity: -1.5, unitPricePence: 333 }), -500)
  assert.equal(stockLineValue({ quantity: 3, unitPricePence: 180 }), 540)
})

test('quickRange', () => {
  // Wednesday 9 Dec 2026
  assert.deepEqual(quickRange('this-week', '2026-12-09'), { from: '2026-12-07', to: '2026-12-13' })
  assert.deepEqual(quickRange('last-week', '2026-12-09'), { from: '2026-11-30', to: '2026-12-06' })
  assert.deepEqual(quickRange('this-month', '2026-12-09'), { from: '2026-12-01', to: '2026-12-31' })
  assert.deepEqual(quickRange('last-month', '2026-03-15'), { from: '2026-02-01', to: '2026-02-28' })
  // Sunday belongs to the week that started the Monday before
  assert.deepEqual(quickRange('this-week', '2026-12-13'), { from: '2026-12-07', to: '2026-12-13' })
})

test('cashUpReference', () => {
  assert.equal(cashUpReference('garrison', '2026-12-07', '2026-12-13'), 'CU-GAR-20261207-20261213')
  assert.equal(cashUpReference('all', '2026-12-01', '2026-12-31'), 'CU-ALL-20261201-20261231')
})

test('parsePence allows a trailing point while typing', () => {
  assert.equal(parsePence('12.'), 1200)
  assert.equal(parsePence('12,'), 1200)
  assert.equal(parsePence('.'), null)
})

test('parseCount only takes whole numbers', () => {
  assert.equal(parseCount('15'), 15)
  assert.equal(parseCount(' 7 '), 7)
  assert.equal(parseCount(''), 0)
  for (const bad of ['1.5', '1e3', '-3', 'abc', '1,000']) assert.equal(parseCount(bad), null, bad)
})

test('isDateKey refuses dates that do not exist', () => {
  assert.equal(isDateKey('2026-02-28'), true)
  assert.equal(isDateKey('2026-02-30'), false)
  assert.equal(isDateKey('2026-04-31'), false)
})

test('isOwnEarlierSend: a clash with your own cash up from this send counts as sent', () => {
  const tried = Date.parse('2026-12-09T01:30:00Z')
  const mine = { createdBy: 'u1', createdAt: '2026-12-09T01:30:02Z' }
  assert.equal(isOwnEarlierSend(mine, 'u1', tried), true)
  // Clock drift between phone and server: a little before the first try still counts
  assert.equal(isOwnEarlierSend({ ...mine, createdAt: '2026-12-09T01:28:30Z' }, 'u1', tried), true)
  // Someone else's, or yours from well before this send, is a real clash
  assert.equal(isOwnEarlierSend({ ...mine, createdBy: 'u2' }, 'u1', tried), false)
  assert.equal(isOwnEarlierSend({ ...mine, createdAt: '2026-12-08T23:00:00Z' }, 'u1', tried), false)
  // Never tried to send: always a clash
  assert.equal(isOwnEarlierSend(mine, 'u1', null), false)
  assert.equal(isOwnEarlierSend(null, 'u1', tried), false)
})
