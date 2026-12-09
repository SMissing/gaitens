/**
 * Saving a cash up so a failure part way never loses one (tested by cash-up-save.test.ts).
 *
 * Supabase calls here aren't one transaction, so the order does the work:
 *   1. the new cash up goes in as not-live (replacedAt set), with its lines;
 *   2. replacing: the old one is retired, pointing at the new one (only if it's still live);
 *   3. the new one goes live (the one-live-per-till-and-day index turns a clash into a conflict).
 * Anything that fails puts the old one back and removes the new one, so there's always exactly
 * the cash up there was before, or the new one. Corrections use the same path, so the original
 * figures stay on record.
 */

export interface NewCashUpRow {
  venue: string
  tillId: string
  tradingDate: string
  createdBy: string
  updatedBy?: string | null
  [column: string]: unknown
}

export interface NewCashUpLine {
  kind: 'receipt' | 'payout'
  amountPence: number
  note: string | null
  sortOrder: number
}

export interface CashUpStore {
  /** Insert with replacedAt set so it isn't live yet; returns its id */
  insertPending(row: NewCashUpRow): Promise<string>
  insertLines(cashUpId: string, lines: NewCashUpLine[]): Promise<void>
  /** Delete a cash up and its lines */
  deleteRow(id: string): Promise<void>
  /** Mark the old one replaced by the new one, only if it's still live; false if it wasn't */
  retire(oldId: string, newId: string): Promise<boolean>
  unretire(oldId: string): Promise<void>
  /** Clear replacedAt; 'conflict' if another live one exists for that till and day */
  goLive(id: string): Promise<'ok' | 'conflict'>
}

export type SaveResult = { id: string } | { conflict: true } | { stale: true }

/** Undo steps must not hide the error that caused them, but their own failure is logged loudly */
async function undo(label: string, step: () => Promise<unknown>) {
  try {
    await step()
  } catch (e) {
    console.error(`CASH UP UNDO FAILED (${label}): check cash_ups by hand`, e)
  }
}

export async function saveCashUp(store: CashUpStore, row: NewCashUpRow, lines: NewCashUpLine[], replaceId?: string): Promise<SaveResult> {
  const id = await store.insertPending(row)
  try {
    if (lines.length) await store.insertLines(id, lines)
  } catch (e) {
    await undo(`delete pending ${id}`, () => store.deleteRow(id))
    throw e
  }

  if (replaceId) {
    let retired: boolean
    try {
      retired = await store.retire(replaceId, id)
    } catch (e) {
      await undo(`delete pending ${id}`, () => store.deleteRow(id))
      throw e
    }
    if (!retired) {
      await undo(`delete pending ${id}`, () => store.deleteRow(id))
      return { stale: true }
    }
  }

  let outcome: 'ok' | 'conflict'
  try {
    outcome = await store.goLive(id)
  } catch (e) {
    if (replaceId) await undo(`unretire ${replaceId}`, () => store.unretire(replaceId))
    await undo(`delete pending ${id}`, () => store.deleteRow(id))
    throw e
  }
  if (outcome === 'conflict') {
    if (replaceId) await undo(`unretire ${replaceId}`, () => store.unretire(replaceId))
    await undo(`delete pending ${id}`, () => store.deleteRow(id))
    return { conflict: true }
  }
  return { id }
}
