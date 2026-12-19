-- V2: refusals log (Challenge 25 / licensing). Any signed-in account can log a refusal from
-- Quick actions; managers review them at Manage · Refusals and export a PDF for a licensing visit.
-- Kept forever: nothing in the app deletes rows, and a deleted user keeps their name on the record.
-- Additive only: a new table, nothing existing is touched.

CREATE TABLE IF NOT EXISTS public.refusals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue text NOT NULL CHECK (venue IN ('Garrison', 'Spirits', 'Bassment')),
  reason text NOT NULL CHECK (reason IN ('no_id', 'fake_id', 'too_drunk', 'proxy', 'barred', 'other')),
  item text NOT NULL CHECK (item IN ('alcohol', 'entry', 'vape', 'other')),
  -- Appearance only, no names
  description text CHECK (description IS NULL OR char_length(description) <= 500),
  "loggedBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  -- Name as it was when logged, so the record still reads right if the account goes
  "loggedByName" text NOT NULL,
  "refusedAt" timestamptz NOT NULL DEFAULT now(),
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS refusals_refused_at_idx ON public.refusals ("refusedAt" DESC);
CREATE INDEX IF NOT EXISTS refusals_venue_idx ON public.refusals (venue, "refusedAt" DESC);

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.refusals ENABLE ROW LEVEL SECURITY;
