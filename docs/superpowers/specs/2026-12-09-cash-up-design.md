# Cash up — design

Date: 2026-12-09 · Branch: v2-redesign · Status: awaiting approval

## Why

Tills are cashed up by hand today. The owners want to know if money is going anywhere they can't account for. Two things serve that: a till count that's easy to do on a phone, and a manager view that turns a run of counts, plus the stock difference, into a plain verdict. The results go into an official PDF, like the training record and the maintenance report.

## Goals

- Staff, managers and admins can cash up a till on a phone. One step at a time, hard to get wrong, "almost fun".
- Every cash up records the venue, till, date, float, each denomination counted, each receipt, each other cash payout and what it was for, and the till's Card and Cash totals.
- The app works out how much each till is up or down.
- Managers and admins pick a venue and a date range, see every cash up and the total up or down, add stock up or down with rough prices, and get a verdict: **Makes sense / A bit off / A problem**.
- Downloadable official PDF of that report.

## Non-goals

- No link to the tills' own systems. The Card and Cash totals are typed in.
- No bank deposit tracking, takings forecasting or stock control beyond the rough up/down lines.
- The Card total is recorded and reported, but isn't part of the up/down sum.

## Anti-goals (it fails if…)

- Staff skip or mistype a denomination because it's buried in a long form.
- A dropped signal or a closed tab loses a half-done count.
- The verdict hides where the gap came from. Cash and stock must show separately as well as combined.
- Anything breaks the live V1 app. All database changes are additive (see the Supabase additive-only rule).

## The maths

For one cash up:

```
counted     = Σ (count × face value) for 1p … £50
accounted   = counted + Σ receipts + Σ other cash payouts − float
difference  = accounted − till Cash total        (+ = up, − = down)
```

For a report (one venue or all venues, over a date range):

```
cash difference  = Σ difference of the cash ups in range
stock difference = Σ (quantity up/down × rough unit price) of the stock lines saved for that venue + range
overall          = cash difference + stock difference
verdict          = |overall| ≤ £5 → Makes sense · ≤ £25 → A bit off · else → A problem
```

The limits (£5 and £25) are stored settings that admins can change. All money is stored as integer pence so rounding can't creep in.

## Approaches considered

- **A. Step-by-step flow (chosen).** One full-screen card per step, big +/− buttons and a number pad, and a running total. Progress is saved on the phone. Built the same way as the clock-out and training flows. Chosen because it makes skipped or mistyped rows unlikely and suits a phone.
- **B. One long form.** Quicker to build, but easy to skip rows and not fun on a phone. That works against the whole point.
- Spreadsheet grid: rejected as unusable on a phone.

## Access

- **Managers and admins:** always have Cash up, for every venue. It sits under Manage → Venue ("Cash up" and "Cash-up reports").
- **Staff:** a manager or admin switches it on per person in the staff editor, ticking which venues they can cash up. It's stored as `users."cashUpVenues" text[]` (empty = no access), the same pattern as `approvesTimeOff`. Staff with access see a **Cash up** row on the You page. Staff can only start and submit cash ups. They can't see reports or past cash ups beyond their own submission confirmation.
- **Reports, stock lines, PDF and till setup:** managers and admins.

## Till setup

Manage → Cash up → Tills. Per venue (Garrison, Spirits, Bassment), managers and admins add, rename, reorder and retire tills. A retired till drops out of the picker but stays on old cash ups.

## The cash-up flow (phone first)

Each step is a full-screen card. A progress bar runs along the top, and a running "counted so far" total sits along the bottom.

1. **Where** — venue (only the ones you can do) → till (that venue's active tills).
2. **When** — staff pick the date themselves from a date picker. Nothing is pre-filled, because most cash ups happen after midnight. The chosen day is spelled out in full ("Tuesday 8 December") and repeated on the review screen. If that till already has a cash up for that date, a clear "Already done" flag shows straight away, with who did it and when. Staff can't submit a second one; managers and admins get "Replace it".
3. **Float** — how much float this till had that day. The app remembers the last float for that till and offers it as the default.
4. **Coins & notes** — one card per denomination: 1p, 2p, 5p, 10p, 20p, 50p, £1, £2, £5, £10, £20, £50. Each card shows a big coin or note graphic, a −/+ stepper and tap-to-type. Coins can be switched to "by bag value" (for example £5 of 10p), and the app converts that to a count, rejecting values that aren't a whole number of coins. Swiping or "Next" moves on, and 0 is a valid answer.
5. **Receipts** — add one at a time: amount, plus an optional note. A list with delete. "No receipts" to skip.
6. **Other cash out** — add one at a time: amount + what it was for (required). "None" to skip.
7. **Till says** — Card total and Cash total.
8. **Review** — denominations table, receipts, payouts, float, and then the result as a large **£X up / £X down / Spot on**. Each section has an edit link. Then Submit.

A small celebration on submit (confetti or a stamp), in keeping with the training flow's tone.

**Drafts:** progress is kept in localStorage per user, so a closed tab resumes where it left off. It's cleared on submit.

**Duplicates:** one cash up per till per date. If one already exists, the flow warns at step 2. Only a manager or admin can replace it, and the old one is kept, marked as replaced.

**After submit:** staff can't edit. Managers and admins can open a cash up and correct it. Corrections are logged with who made them and when.

## Reports (managers and admins)

Manage → Cash-up reports.

- **Filters:** venue (or all), and a date range with quick picks (this week, last week, this month, last month, custom).
- **Summary:** a big verdict badge, with cash difference, stock difference and overall shown separately. Totals for counted cash, receipts, payouts, and the till's Cash and Card.
- **List:** every cash up in range (date, venue, till, who, difference), coloured up/down. Tap for the full breakdown.
- **Stock:** add lines (item, quantity up or down, rough unit price, optional note). The line value shows live. Saved as a stock check tied to the venue and date range, so reopening the same range shows them again.
- **Download PDF.**

## Official PDF

"Cash-up report", in the same house style as `lib/v2/training-record-pdf.tsx` and `maintenance-report-pdf.tsx`: Gaitens Leisure Group Ltd header, a reference (`CU-…`), venue, period, and the generated date and who generated it. Sections: summary and verdict, a cash-ups table, a per-cash-up breakdown (denominations, receipts, payouts), stock lines, and a declaration with signature lines (counted by / checked by). Page numbers. Made server-side with `@react-pdf/renderer`.

## Data (all new, additive)

- `tills` — id, venue, name, sortOrder, active, createdAt
- `cash_ups` — id, venue, tillId, date, floatPence, denominations (jsonb of denomination → count), tillCashPence, tillCardPence, countedPence, differencePence (stored at submit), createdBy, createdAt, replacedBy (nullable), updatedBy/updatedAt
- `cash_up_lines` — id, cashUpId, kind (`receipt` | `payout`), amountPence, note
- `stock_checks` — id, venue (or `all`), fromDate, toDate, createdBy, createdAt
- `stock_check_lines` — id, stockCheckId, item, quantity (signed), unitPricePence, note
- `cash_up_settings` — the two verdict limits (single row)
- `users."cashUpVenues" text[] DEFAULT '{}'`

Delivered as the next numbered scripts in `scripts/`, run against the shared database.

## Left to the builder

Exact visuals within the existing V2 design system (`components/v2/ui`). The coin and note graphics. Animation details. API route shapes. How the summary lays out at desktop width (`Columns`, like other Manage pages).

## Calls I made (for you to check)

- Managers get every venue; staff are limited to the venues ticked for them.
- Staff can't see past cash ups or reports.
- One cash up per till per trading day (confirmed). Replacing one is manager-only and the old one is kept.
- The date is always picked by hand; there's no automatic default. An already-done till and date is flagged as soon as the date is picked.
- Coins can be entered by bag value as well as by count.
- The float defaults to that till's last float.
- Stock lines belong to a venue + date range, not to a single cash up.
