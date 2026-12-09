import { test } from 'node:test'
import assert from 'node:assert/strict'
import { saveCashUp, type CashUpStore, type NewCashUpRow } from './cash-up-save'

interface Row extends NewCashUpRow {
  id: string
  replacedAt: string | null
  replacedBy: string | null
}

/** In-memory stand-in for the cash_ups tables, with the one-live-per-till-and-day rule and switchable failures */
function fakeStore(fail: Partial<Record<keyof CashUpStore, boolean>> = {}) {
  const rows = new Map<string, Row>()
  const lines = new Map<string, unknown[]>()
  let n = 0
  const live = (r: Row) => r.replacedAt == null
  const boom = (op: keyof CashUpStore) => {
    if (fail[op]) throw new Error(`${op} failed`)
  }
  const store: CashUpStore = {
    async insertPending(row) {
      boom('insertPending')
      const id = `row${++n}`
      rows.set(id, { ...row, id, replacedAt: 'pending', replacedBy: null })
      return id
    },
    async insertLines(id, ls) {
      boom('insertLines')
      lines.set(id, ls)
    },
    async deleteRow(id) {
      boom('deleteRow')
      rows.delete(id)
      lines.delete(id)
    },
    async retire(oldId, newId) {
      boom('retire')
      const r = rows.get(oldId)
      if (!r || !live(r)) return false
      r.replacedAt = 'now'
      r.replacedBy = newId
      return true
    },
    async unretire(oldId) {
      boom('unretire')
      const r = rows.get(oldId)!
      r.replacedAt = null
      r.replacedBy = null
    },
    async goLive(id) {
      boom('goLive')
      const r = rows.get(id)!
      const clash = [...rows.values()].some(o => o.id !== id && live(o) && o.tillId === r.tillId && o.tradingDate === r.tradingDate)
      if (clash) return 'conflict'
      r.replacedAt = null
      return 'ok'
    },
  }
  const liveFor = (tillId: string, date: string) => [...rows.values()].filter(r => live(r) && r.tillId === tillId && r.tradingDate === date)
  return { store, rows, lines, liveFor, fail }
}

const row = (extra: Partial<NewCashUpRow> = {}): NewCashUpRow => ({
  venue: 'garrison',
  tillId: 't1',
  tradingDate: '2026-12-08',
  createdBy: 'u1',
  ...extra,
})
const someLines = [{ kind: 'receipt' as const, amountPence: 1250, note: 'Cash & carry', sortOrder: 0 }]

test('create: saved live with its lines', async () => {
  const f = fakeStore()
  const res = await saveCashUp(f.store, row(), someLines)
  assert.ok('id' in res)
  assert.equal(f.liveFor('t1', '2026-12-08').length, 1)
  assert.deepEqual(f.lines.get((res as { id: string }).id), someLines)
})

test('create: if the lines fail, nothing is left behind', async () => {
  const f = fakeStore({ insertLines: true })
  await assert.rejects(saveCashUp(f.store, row(), someLines))
  assert.equal(f.rows.size, 0)
})

test('create: a second one for the same till and day is a conflict and leaves one', async () => {
  const f = fakeStore()
  await saveCashUp(f.store, row(), someLines)
  const res = await saveCashUp(f.store, row(), someLines)
  assert.deepEqual(res, { conflict: true })
  assert.equal(f.liveFor('t1', '2026-12-08').length, 1)
  assert.equal(f.rows.size, 1)
})

test('replace: old kept and pointing at the new one, new one live', async () => {
  const f = fakeStore()
  const first = (await saveCashUp(f.store, row(), someLines)) as { id: string }
  const second = (await saveCashUp(f.store, row({ createdBy: 'u1', updatedBy: 'm1' }), [], first.id)) as { id: string }
  const live = f.liveFor('t1', '2026-12-08')
  assert.equal(live.length, 1)
  assert.equal(live[0].id, second.id)
  assert.equal(f.rows.get(first.id)!.replacedBy, second.id)
  assert.deepEqual(f.lines.get(first.id), someLines, 'the original lines are untouched')
})

test('replace: if the old one is no longer live, nothing changes', async () => {
  const f = fakeStore()
  const first = (await saveCashUp(f.store, row(), someLines)) as { id: string }
  await saveCashUp(f.store, row(), [], first.id)
  const res = await saveCashUp(f.store, row(), [], first.id)
  assert.deepEqual(res, { stale: true })
  assert.equal(f.liveFor('t1', '2026-12-08').length, 1)
  assert.equal(f.rows.size, 2)
})

test('replace: if the new one can’t go live, the old one is live again', async () => {
  const f = fakeStore()
  const first = (await saveCashUp(f.store, row(), someLines)) as { id: string }
  f.fail.goLive = true
  await assert.rejects(saveCashUp(f.store, row(), [], first.id))
  const live = f.liveFor('t1', '2026-12-08')
  assert.equal(live.length, 1)
  assert.equal(live[0].id, first.id)
  assert.equal(f.rows.get(first.id)!.replacedBy, null)
  assert.equal(f.rows.size, 1)
})

test('replace: if the new lines fail, the old one is untouched', async () => {
  const f = fakeStore()
  const first = (await saveCashUp(f.store, row(), someLines)) as { id: string }
  f.fail.insertLines = true
  await assert.rejects(saveCashUp(f.store, row(), someLines, first.id))
  assert.equal(f.liveFor('t1', '2026-12-08')[0].id, first.id)
  assert.equal(f.rows.size, 1)
})
