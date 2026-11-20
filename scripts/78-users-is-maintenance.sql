-- V2: maintenance as an add-on to a normal account (Figma: Edit staff 127:1711,
-- "Maintenance team" tick box). Additive: defaults to false, the live app ignores it,
-- and existing role = 'maintenance' accounts keep working as before.
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS "isMaintenance" boolean NOT NULL DEFAULT false;
