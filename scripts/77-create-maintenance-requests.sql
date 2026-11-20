-- V2: "Request a fix" (Figma: Maintenance add-on, Request a fix 127:1571 and Requests 126:1507).
-- Anyone can log a fault; the maintenance team and managers book and close it. Additive only.

CREATE TABLE IF NOT EXISTS public.maintenance_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  venue text,
  spot text CHECK (spot IS NULL OR char_length(spot) <= 200),
  urgency text NOT NULL DEFAULT 'week' CHECK (urgency IN ('low', 'week', 'urgent')),
  "photoUrl" text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'booked', 'done')),
  "bookedFor" date,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  "requestedBy" uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  "updatedBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "doneAt" timestamptz
);

CREATE INDEX IF NOT EXISTS maintenance_requests_status_idx ON public.maintenance_requests (status, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS maintenance_requests_requester_idx ON public.maintenance_requests ("requestedBy");

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
