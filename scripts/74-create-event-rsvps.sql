-- V2: optional RSVPs on events (Figma: Calendar · Event, "I'm going / Maybe / Can't").
-- Additive only: the live app ignores both the new column and the new table.

-- Off by default, so existing events and the live app's inserts are unaffected.
ALTER TABLE public.upcoming_events
  ADD COLUMN IF NOT EXISTS "rsvpEnabled" boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.event_rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "eventId" uuid NOT NULL REFERENCES public.upcoming_events(id) ON DELETE CASCADE,
  "userId" uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('going', 'maybe', 'not_going')),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("eventId", "userId")
);

CREATE INDEX IF NOT EXISTS event_rsvps_event_idx ON public.event_rsvps ("eventId");

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
