-- V2: more than one video per training module.
-- The first video stays in training_courses."videoUrl" (the live app reads it and keeps showing it);
-- the second video onwards go in "extraVideoUrls", in watching order.
-- Additive only: one new column, defaults to an empty list, the live app ignores it.

ALTER TABLE public.training_courses
  ADD COLUMN IF NOT EXISTS "extraVideoUrls" jsonb NOT NULL DEFAULT '[]'::jsonb;
