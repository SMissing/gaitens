-- V2: each job done on a maintenance shift, with the venue it was done at.
-- Clock out asks for one line per job (venue + what was done) instead of free-text notes,
-- so managers can pull a dated maintenance log for one venue (Manage · Maintenance log · Report).
-- The clock-out route still writes the jobs into maintenance_shifts.notes as text, so V1 keeps working.
-- Additive only.

CREATE TABLE IF NOT EXISTS public.maintenance_shift_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "shiftId" uuid NOT NULL REFERENCES public.maintenance_shifts(id) ON DELETE CASCADE,
  venue text NOT NULL CHECK (venue IN ('Garrison', 'Spirits', 'Bassment', 'Other')),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 500),
  -- Order the jobs were listed in at clock out
  position smallint NOT NULL DEFAULT 0,
  -- Set when the line came from ticking off a fix request
  "requestId" uuid REFERENCES public.maintenance_requests(id) ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS maintenance_shift_jobs_shift_idx ON public.maintenance_shift_jobs ("shiftId", position);
CREATE INDEX IF NOT EXISTS maintenance_shift_jobs_venue_idx ON public.maintenance_shift_jobs (venue);

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.maintenance_shift_jobs ENABLE ROW LEVEL SECURITY;
