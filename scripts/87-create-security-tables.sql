-- Phase 2 (security) and phase 3 (emails). Additive only: three new tables, nothing existing changes.
-- RLS on with no policies, so only the server (service role) can read or write them.

-- 1. Management login: links a portal user to a Supabase Auth account.
--    The email lives here, not on users, because users is readable with the public anon key.
create table if not exists public.user_accounts (
  "userId" uuid primary key references public.users(id) on delete cascade,
  "authUserId" uuid unique,
  email text not null unique check (email = lower(email) and length(email) <= 254),
  "invitedAt" timestamptz,
  "invitedBy" uuid references public.users(id) on delete set null,
  "linkedAt" timestamptz,
  "lastLoginAt" timestamptz,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
alter table public.user_accounts enable row level security;

-- 2. Access log: who opened private information. Kept for 12 months (pruned by the app).
create table if not exists public.access_log (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid references public.users(id) on delete set null,
  "userName" text not null,
  action text not null check (action in ('view', 'download', 'export', 'change')),
  resource text not null check (length(resource) <= 60),
  "subjectId" uuid,
  "subjectName" text,
  venue text,
  detail text check (detail is null or length(detail) <= 300),
  "createdAt" timestamptz not null default now()
);
create index if not exists access_log_created_idx on public.access_log ("createdAt" desc);
create index if not exists access_log_user_idx on public.access_log ("userId", "createdAt" desc);
alter table public.access_log enable row level security;

-- 3. Data requests and complaints from staff (copy of my data, correct, delete, complaint).
create table if not exists public.data_requests (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid references public.users(id) on delete set null,
  "userName" text not null,
  kind text not null check (kind in ('copy', 'correct', 'delete', 'complaint', 'question')),
  details text not null check (length(details) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'in_progress', 'done')),
  response text check (response is null or length(response) <= 2000),
  "handledBy" uuid references public.users(id) on delete set null,
  "handledByName" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists data_requests_status_idx on public.data_requests (status, "createdAt" desc);
create index if not exists data_requests_user_idx on public.data_requests ("userId", "createdAt" desc);
alter table public.data_requests enable row level security;
