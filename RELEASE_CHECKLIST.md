# V2 release checklist

V1 and V2 share one Supabase database. Until V1 is switched off, every database change on the
V2 branch is **additive only**. The steps below are the ones that can only happen at release,
once V1 is no longer serving anyone. Do them in order.

## Before deploying V2

- [ ] **Set `SESSION_SECRET`** in the production environment: 32 or more random bytes, e.g.
      `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
      Without it, sessions are signed with the service role key, which works but is not ideal.
      Everyone is signed out once when V2 goes live (old cookies were unsigned).
- [ ] **Supabase Auth → URL configuration**: add
      `https://<portal domain>/login/management/set-password` to Redirect URLs, and set
      `NEXT_PUBLIC_APP_URL=https://<portal domain>` so invite links point at the live site.
- [ ] **Supabase Auth → SMTP**: set up a real sender (e.g. Resend or the company mail).
      The built-in sender only delivers a few emails an hour and only to project team members.
- [ ] **Supabase Auth → Email templates**: reword "Invite user" and "Reset password" for the portal.
- [ ] Have every manager and admin set their management login (Manage → Admin → Accounts →
      add email → Send invite). Check each shows "Management login".
- [ ] Get the Privacy page wording (`app/you/privacy/page.tsx`, marked DRAFT) checked by
      whoever handles data protection for Gaitens.

## At release (V1 switched off)

### 1. Barred photos (private bucket)

- [ ] Re-run the copy so photos uploaded through V1 since the first copy are in the private bucket:
      `npx tsx --env-file=.env scripts/copy-barred-photos.ts`
- [ ] Dry run the delete, read the list, then delete the public copies:
      `npx tsx --env-file=.env scripts/release/delete-public-barred-photos.ts`
      `npx tsx --env-file=.env scripts/release/delete-public-barred-photos.ts --yes-v1-is-retired`
- [ ] Remove the public bucket upload from `app/api/barred/upload/route.ts` (it writes to both
      buckets until release), and switch `/api/barred` to signed links (`lib/v2/barred-photos.ts`).

### 2. Managers on the management login only

- [ ] Set `MANAGEMENT_LOGIN_REQUIRED=true`. Managers and admins then can't sign in with a
      4 digit code (`app/api/auth/login/route.ts`).

### 3. Lock down the `users` table (important)

Today the `users` table has two RLS policies that let **anyone with the public anon key**
(it ships in the browser) read every row, **including staff codes**, and change any row:

- `Allow all users read access` — SELECT, `using (true)`
- `Allow managers to manage users` — ALL, `using (true)`

V1 depends on these from the browser, so they stay until V1 is off. V2 reads `users` from the
server only, but through `createServerClient()` (anon key). At release, first point
`createServerClient()` in `lib/db.ts` at the service role key (it never runs in the browser) and
check no client component queries `users`, then replace the policies:

```sql
drop policy "Allow all users read access" on public.users;
drop policy "Allow managers to manage users" on public.users;
-- No replacement policies: only the server (service role) reads or writes users.
```

Then check the other V1-era tables for the same `using (true)` pattern:

```sql
select tablename, policyname, cmd, qual from pg_policies
where schemaname = 'public' and qual = 'true' order by tablename;
```

### 4. After release

- [ ] Delete the release-only scripts in `scripts/release/`.
- [ ] The access log prunes itself to 12 months whenever an admin opens it.
