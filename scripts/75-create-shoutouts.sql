-- V2: public thank-yous between staff (Figma: Quick actions · Shout-out). Additive only.

CREATE TABLE IF NOT EXISTS public.shoutouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "fromUserId" uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  "toUserId" uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason text,
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 500),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  CHECK ("fromUserId" <> "toUserId")
);

CREATE INDEX IF NOT EXISTS shoutouts_created_idx ON public.shoutouts ("createdAt" DESC);
CREATE INDEX IF NOT EXISTS shoutouts_to_idx ON public.shoutouts ("toUserId");

-- RLS on with no policies: only the service role (server API routes) can read or write.
ALTER TABLE public.shoutouts ENABLE ROW LEVEL SECURITY;
