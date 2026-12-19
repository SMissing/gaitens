# Gaitens Portal: compliance + reorganisation handoff (18 Dec 2026)

Drop this file in the repo (e.g. `docs/handoff-2026-12.md`) and tell Claude in VS Code: "Read docs/handoff-2026-12.md first."

Figma file: https://www.figma.com/design/OE9LmrogRCASWFNW71VDjc
Plan doc: https://claude.ai/artifact/KL6P49SBP3T8Lw65njtdko

---

## 1. Decisions already made (don't re-ask)

| Topic | Decision |
|---|---|
| Manager/admin login | Separate **Management login** page. Real Supabase Auth users (email + password). |
| Staff login | Stays 4-digit code. **Nothing private reachable from a staff session.** |
| Refusals log | Every account can log. Kept forever. |
| Right to work scans | Venue managers can do them (not only admins). |
| Where things live | Staff front doors: **You → Safety & me** and **Quick actions → Log it**. Managers: **Manage → Compliance**. |
| Page rule | One row in Manage or You = one page. Old separate pages become **tabs** (segmented control under the title). Adding opens a **sheet**, not a page. |
| Answer buttons | Use the new **Choice** button. Pills only for filters/status. |
| Style | No grain/noise. Yellow #FFF200 = main buttons only. Squircle corners. One yellow CTA per screen. |

## 2. Build order (phases)

1. **Refusals log** (all accounts) – form + manager review list.
2. **Security** – Management login (Supabase Auth), move barred photos out of the public `photo-albums` bucket into a private bucket with signed URLs, access log, privacy page, complaints route.
3. **Emails** on manager/admin accounts (users table has no email today; `lib/email.ts` only sends to one fixed address).
4. **Emergency contacts** – staff add their own, managers view for their venue.
5. **Compliance hub + phone scanner to PDF** – 4 sections from the checklist: Health & Safety, Fire, Licences, Security & CT. Each item is Scan / Log / Sign-off / Personal. Status: Done / Due within 14 days / Overdue. Owners: James (Garrison), Sam (Spirits), Matt (Bassment), Kyle oversees.
6. **Move old pages** into the new structure (below).
7. **Logbooks** – accident, incident/vulnerability, visitors (Licensing Connect style).

Do one phase per branch/PR.

## 3. New structure

**Manage (9 rows)**: Inbox (Time off, Badge requests, Reports) · Staff (People, Training, Badges) · Publish (Notices, Events, Blog, EOTM) · Learning content (Courses, Badges) · Compliance (Documents, Logbooks, People, Settings) · Cash ups (Tonight, History, Safe) · Barred list (List, Terms, Disclaimer log) · Maintenance (Jobs, Rota, Hours) · Admin (Accounts, Venues, Access log, Requests – admins only).
Meetings + management calendar → Calendar tab as a "Managers" layer. Community → Home.

**You**: Safety & me (stays above Your stuff) · Time off · My progress (Training, Badges, Game scores) · My submissions (Reports, Ideas, Feedback) · Handbook (Handbook, Venues & who to call). Settings: Appearance, Notifications, Log out.

**Quick actions → Log it**: 2x2 tiles: Refusal, Accident, Incident, Visitor. Vote stays.

Cash up assumptions to confirm with Sam: expected takings from Square, £200 float, two-person sign-off, Z-read photo, difference over £10 alerts Kyle.

## 4. Figma pages to build from

| Page | What's on it |
|---|---|
| 🛡 Compliance: where it lives (135:74) | Staff side + manager side screens, scanner, refusals |
| 🧭 Manage & You: fewer pages (141:74) | Manage hub, Staff, Publish, Maintenance, Barred, You pages, Added pages (Log it, Accident, Incident, Logbooks, Checkpoints, Cash up, Admin) |
| Choice button section (173:971) | The Choice component + how-to board |

Get exact values with the Figma MCP (`get_design_context` on a node) rather than guessing.

## 5. Choice button spec (replaces answer pills)

```
Choice (component set 173:1002)
  Size  = Row  → 44px tall, label only (optional 16px icon)
        = Tile → 76px tall, 22px icon on top, label below
  State = Default  → bg #1c1c1c, label #d4d4d4 Geist Medium
        = Selected → bg #262626, 1.5px inside border #f5f5f5, label #f5f5f5 Geist SemiBold
  Radius 14, squircle (corner-shape: squircle inside @supports)
  Label: centred, 1 line, truncates with … (never spills)
  Padding: 4px sides (Row), 8px (Tile)
```

Layout rules:
- 2–4 options → one row, equal widths (CSS grid `repeat(n, 1fr)`, gap 8px).
- 5+ options → 3 per row; empty cells stay empty.
- Tiles for options with a picture (What happened, Why refused, What kind).
- Multi-select works the same, several can be Selected.
- Pills only for filters/status badges (Done, Overdue, account type).
- Must be a real `<button role="radio">` / checkbox with `aria-checked`, keyboard focus ring, respects `prefers-reduced-motion`.

Already used on: Accident, Incident, Log a refusal, Staff venue filter.

## 6. Repo facts found

- Next.js 14, Tailwind 3.4, Supabase, custom cookie auth on 4-digit codes (`middleware.ts`, `lib/auth.ts`).
- `globals.css` uses Tailwind v4 `@theme inline` syntax but the app runs v3.4, so `--color-*` tokens are undefined (fix if not done yet).
- Maintenance should become an `is_maintenance` flag on users, not a separate role.
- Pages are split across `/`, `/manager`, `/admin` with duplicates.
