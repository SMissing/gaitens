-- V2: team meetings with an agenda, attendees and minutes (Figma: Manage · Meetings 73:993).
-- Additive only. The V1 one-to-one meeting requests (meetings, meeting_*) are untouched.

CREATE TABLE IF NOT EXISTS public.team_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  "startsAt" timestamptz NOT NULL,
  "durationMinutes" integer CHECK ("durationMinutes" IS NULL OR "durationMinutes" BETWEEN 5 AND 720),
  location text CHECK (location IS NULL OR char_length(location) <= 200),
  agenda text[] NOT NULL DEFAULT '{}',
  minutes text CHECK (minutes IS NULL OR char_length(minutes) <= 20000),
  "minutesBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  "minutesAt" timestamptz,
  "createdBy" uuid REFERENCES public.users(id) ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS team_meetings_starts_idx ON public.team_meetings ("startsAt" DESC);

CREATE TABLE IF NOT EXISTS public.team_meeting_attendees (
  "meetingId" uuid NOT NULL REFERENCES public.team_meetings(id) ON DELETE CASCADE,
  "userId" uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  -- Null until someone marks the register after the meeting
  attended boolean,
  PRIMARY KEY ("meetingId", "userId")
);

CREATE INDEX IF NOT EXISTS team_meeting_attendees_user_idx ON public.team_meeting_attendees ("userId");

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.team_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_meeting_attendees ENABLE ROW LEVEL SECURITY;
