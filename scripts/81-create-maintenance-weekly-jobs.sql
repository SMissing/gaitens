-- V2: weekly maintenance jobs (Figma: Maintenance · today 125:1641 "Weekly jobs", plus the
-- notes "Weekly jobs that need doing list" and "Edit jobs for maintenance").
-- A recurring checklist managers edit; the maintenance team ticks each job off once a week.
-- Additive only.

CREATE TABLE IF NOT EXISTS public.maintenance_weekly_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  -- NULL means all venues
  venue text CHECK (venue IS NULL OR char_length(venue) <= 50),
  -- ISO weekday the job is due: 1 = Monday ... 7 = Sunday
  weekday smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  active boolean NOT NULL DEFAULT true,
  "createdBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.maintenance_weekly_job_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "jobId" uuid NOT NULL REFERENCES public.maintenance_weekly_jobs(id) ON DELETE CASCADE,
  -- Monday of the week this tick counts for (Europe/London)
  "weekStart" date NOT NULL,
  "doneBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  "doneAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("jobId", "weekStart")
);

CREATE INDEX IF NOT EXISTS maintenance_weekly_jobs_active_idx ON public.maintenance_weekly_jobs (active, weekday);
CREATE INDEX IF NOT EXISTS maintenance_weekly_job_checks_week_idx ON public.maintenance_weekly_job_checks ("weekStart");

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.maintenance_weekly_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_weekly_job_checks ENABLE ROW LEVEL SECURITY;
