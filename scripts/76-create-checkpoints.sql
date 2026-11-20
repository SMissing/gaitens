-- V2: QR check stations (Figma: Quick actions "Scan a Checkpoint" + note "if a check is late
-- by 10 minutes managers get a notification"). Additive only; all three tables are server-only.

CREATE TABLE IF NOT EXISTS public.checkpoints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  venue text,
  -- Printed into the QR code as /checkpoint/<token>; unguessable so a photo of one QR can't log another
  token text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  "intervalMinutes" integer NOT NULL DEFAULT 60 CHECK ("intervalMinutes" BETWEEN 5 AND 1440),
  -- Optional daily window (UK time) when checks are due; both null = always
  "activeFrom" time,
  "activeTo" time,
  active boolean NOT NULL DEFAULT true,
  "createdBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.checkpoint_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "checkpointId" uuid NOT NULL REFERENCES public.checkpoints(id) ON DELETE CASCADE,
  "userId" uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  "scannedAt" timestamptz NOT NULL DEFAULT now(),
  note text CHECK (note IS NULL OR char_length(note) <= 500)
);

CREATE INDEX IF NOT EXISTS checkpoint_scans_recent_idx ON public.checkpoint_scans ("checkpointId", "scannedAt" DESC);

-- One row per missed check, so managers are pinged once per late window
CREATE TABLE IF NOT EXISTS public.checkpoint_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "checkpointId" uuid NOT NULL REFERENCES public.checkpoints(id) ON DELETE CASCADE,
  "dueAt" timestamptz NOT NULL,
  "alertedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("checkpointId", "dueAt")
);

ALTER TABLE public.checkpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkpoint_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkpoint_alerts ENABLE ROW LEVEL SECURITY;
