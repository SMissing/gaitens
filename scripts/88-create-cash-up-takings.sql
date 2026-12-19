-- V2: a venue's Cash taken and Card taken for a trading day (the tills don't report them separately).
-- Asked once per venue and day, by whoever cashes up the first till there. A venue and day is
-- up or down by: every till's (counted + receipts + other cash out − float) − Cash taken.
-- Corrections keep the original on record (replacedAt set), like cash_ups.
-- From now on cash_ups rows store "tillCashPence" = 0 and "tillCardPence" = 0, so their
-- "differencePence" is that till's cash (counted + receipts + other cash out − float).
-- Additive only: one new table.

CREATE TABLE IF NOT EXISTS public.cash_up_takings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue text NOT NULL CHECK (venue IN ('garrison', 'spirits', 'bassment')),
  "tradingDate" date NOT NULL,
  "cashPence" integer NOT NULL CHECK ("cashPence" >= 0),
  "cardPence" integer NOT NULL CHECK ("cardPence" >= 0),
  "createdBy" uuid NOT NULL REFERENCES public.users(id),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "replacedAt" timestamptz,
  "replacedBy" uuid REFERENCES public.cash_up_takings(id),
  "updatedBy" uuid REFERENCES public.users(id),
  "updatedAt" timestamptz
);

-- One live figure per venue per trading day
CREATE UNIQUE INDEX IF NOT EXISTS cash_up_takings_one_live_per_venue_day
  ON public.cash_up_takings (venue, "tradingDate") WHERE "replacedAt" IS NULL;

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.cash_up_takings ENABLE ROW LEVEL SECURITY;
