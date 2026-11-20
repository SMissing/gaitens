-- V2: who approves time off (Figma note on Manage · Approvals 63:565: "Only Chelsea should be
-- allowed to approve or deny holiday requests, but all managers can see the request").
-- Additive: defaults to false and the live app ignores it. Until at least one active account
-- has it ticked, V2 falls back to letting admins approve (as before).
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS "approvesTimeOff" boolean NOT NULL DEFAULT false;
