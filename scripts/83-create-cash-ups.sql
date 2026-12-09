-- V2: cash ups (Manage · Cash up, and You · Cash up for staff given access).
-- Tills per venue, one cash up per till per trading day (denominations, receipts, other cash out,
-- float, the till's Card and Cash totals), rough stock up/down lines for a venue and period,
-- and the verdict limits. Money is whole pence.
-- Additive only: new tables, plus users."cashUpVenues" (defaults to empty, the live app ignores it).

CREATE TABLE IF NOT EXISTS public.tills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue text NOT NULL CHECK (venue IN ('garrison', 'spirits', 'bassment')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  "sortOrder" integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cash_ups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue text NOT NULL CHECK (venue IN ('garrison', 'spirits', 'bassment')),
  "tillId" uuid NOT NULL REFERENCES public.tills(id),
  "tradingDate" date NOT NULL,
  "floatPence" integer NOT NULL CHECK ("floatPence" >= 0),
  -- { "1p": 12, "£20": 4, ... }
  denominations jsonb NOT NULL DEFAULT '{}'::jsonb,
  "countedPence" integer NOT NULL,
  "receiptsPence" integer NOT NULL,
  "payoutsPence" integer NOT NULL,
  "tillCashPence" integer NOT NULL CHECK ("tillCashPence" >= 0),
  "tillCardPence" integer NOT NULL CHECK ("tillCardPence" >= 0),
  -- counted + receipts + payouts − float − till cash: + up, − down
  "differencePence" integer NOT NULL,
  "createdBy" uuid NOT NULL REFERENCES public.users(id),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  -- Set when a manager replaced this cash up with a new one (kept for the record)
  "replacedAt" timestamptz,
  "replacedBy" uuid REFERENCES public.cash_ups(id),
  "updatedBy" uuid REFERENCES public.users(id),
  "updatedAt" timestamptz
);

-- One live cash up per till per trading day
CREATE UNIQUE INDEX IF NOT EXISTS cash_ups_one_live_per_till_day
  ON public.cash_ups ("tillId", "tradingDate") WHERE "replacedAt" IS NULL;
CREATE INDEX IF NOT EXISTS cash_ups_venue_date_idx ON public.cash_ups (venue, "tradingDate");

CREATE TABLE IF NOT EXISTS public.cash_up_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "cashUpId" uuid NOT NULL REFERENCES public.cash_ups(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('receipt', 'payout')),
  "amountPence" integer NOT NULL CHECK ("amountPence" >= 0),
  note text CHECK (note IS NULL OR char_length(note) <= 120),
  "sortOrder" integer NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS cash_up_lines_cash_up_idx ON public.cash_up_lines ("cashUpId", "sortOrder");

CREATE TABLE IF NOT EXISTS public.stock_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue text NOT NULL CHECK (venue IN ('garrison', 'spirits', 'bassment', 'all')),
  "fromDate" date NOT NULL,
  "toDate" date NOT NULL,
  "createdBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE (venue, "fromDate", "toDate")
);

CREATE TABLE IF NOT EXISTS public.stock_check_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "stockCheckId" uuid NOT NULL REFERENCES public.stock_checks(id) ON DELETE CASCADE,
  item text NOT NULL CHECK (char_length(item) BETWEEN 1 AND 80),
  -- Signed: + up, − down
  quantity numeric NOT NULL,
  "unitPricePence" integer NOT NULL CHECK ("unitPricePence" >= 0),
  note text CHECK (note IS NULL OR char_length(note) <= 120),
  "sortOrder" integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.cash_up_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  "okPence" integer NOT NULL DEFAULT 500,
  "offPence" integer NOT NULL DEFAULT 2500,
  CHECK ("okPence" < "offPence")
);
INSERT INTO public.cash_up_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

-- Staff who may cash up, and where ('garrison', 'spirits', 'bassment'). Managers and admins always can.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS "cashUpVenues" text[] NOT NULL DEFAULT '{}';

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.tills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_up_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_check_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_up_settings ENABLE ROW LEVEL SECURITY;
