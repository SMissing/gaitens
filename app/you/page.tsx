/* eslint-disable @next/next/no-img-element -- venue sticker from Figma */
import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  Coins,
  Gamepad2,
  GraduationCap,
  MessageSquare,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { ROLE_LABEL } from '@/lib/v2/format'
import { getFixRequests } from '@/lib/v2/fixes-data'
import { getLearnStats, getTrainingModules } from '@/lib/v2/training-data'
import { todayKey, daysBetween } from '@/lib/v2/time-off'
import { venueFromText } from '@/lib/v2/venues'
import { cashUpVenuesFor } from '@/lib/v2/cash-up'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { Avatar, IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { VenueStickers } from '@/components/v2/home/HomeHeader'
import { VENUES } from '@/components/v2/calendar/EventArt'
import { LogOutButton } from '@/components/v2/you/LogOutButton'
import { Column, Columns } from '@/components/v2/ui/Columns'
import { HANDBOOK_BOOKS } from '@/lib/handbook/books'
import { PopNumber } from '@/components/v2/ui/PopNumber'

function tenure(createdAt: string) {
  const months = Math.floor((Date.now() - Date.parse(createdAt)) / (30.44 * 86_400_000))
  if (months < 1) return { value: 'New', label: 'At Gaitens' }
  if (months < 12) return { value: `${months} mo`, label: 'At Gaitens' }
  const years = Math.floor(months / 12)
  return { value: `${years} yr${years === 1 ? '' : 's'}`, label: 'At Gaitens' }
}

function Row({ href, icon, tone, label, value }: { href: string; icon: ReactNode; tone: string; label: string; value?: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
        <IconTile className={tone}>{icon}</IconTile>
        <span className="min-w-0 flex-1 truncate text-base font-semibold text-gl-fg">{label}</span>
        {value && <span className="shrink-0 text-sm text-gl-muted">{value}</span>}
        <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
      </Link>
    </li>
  )
}

function ManageLink() {
  return (
    <Link
      href="/manage"
      className="flex items-center gap-3 rounded-[18px] border border-gl-manage/40 bg-gl-manage/[0.1] px-3.5 py-3 hover:bg-gl-manage/[0.16]"
    >
      <IconTile className="bg-gl-manage/[0.25] text-[#B58CFF]">
        <BadgeCheck />
      </IconTile>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-semibold text-gl-fg">Manage</span>
        <span className="text-xs text-gl-muted">Approvals, staff and admin tools</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
    </Link>
  )
}

/** Desktop third column (Figma: Desktop · You 113:2579): the handbook's chapters a click away. */
function HandbookColumn() {
  return (
    <section className="flex flex-col gap-3">
      <SectionLabel className="text-gl-calendar">Staff handbook</SectionLabel>
      <Link
        href="/handbook"
        className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3 text-[15px] text-gl-subtle transition-colors hover:border-white/15"
      >
        <Search className="size-[18px]" />
        Search the handbook
      </Link>
      {HANDBOOK_BOOKS.map(book => (
        <div key={book.id} className="flex flex-col gap-2">
          <p className="px-1 pt-2 text-[13px] font-semibold text-gl-muted">{book.title}</p>
          <Surface>
            <ul className="divide-y divide-gl-hairline">
              {book.sections.slice(0, 6).map(s => (
                <li key={s.id}>
                  <Link
                    href={`/handbook?book=${book.id}&section=${s.id}`}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-white/[0.03]"
                  >
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold capitalize text-gl-fg">{s.title.toLowerCase()}</span>
                    <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                  </Link>
                </li>
              ))}
              {book.sections.length > 6 && (
                <li>
                  <Link
                    href={`/handbook?book=${book.id}`}
                    className="block px-3.5 py-2.5 text-sm font-semibold text-gl-muted hover:text-gl-fg"
                  >
                    All {book.sections.length} chapters
                  </Link>
                </li>
              )}
            </ul>
          </Surface>
        </div>
      ))}
    </section>
  )
}

/** Figma: You (96:2060), and Desktop · You (113:2579) at lg. Profile card, your stuff, handbook, log out. */
export default async function YouPage() {
  const user = await requireAuth()
  const supabase = createServerClient()
  const isManager = user.role === 'manager' || user.role === 'admin'

  const [modules, { count: badges }, { data: holidays }, { data: scores }, fixes] = await Promise.all([
    getTrainingModules(user),
    supabase.from('user_achievements').select('id', { count: 'exact', head: true }).eq('userId', user.id).eq('completed', true),
    supabase.from('holiday_requests').select('startDate, endDate').eq('userId', user.id).eq('status', 'approved'),
    supabase.from('stacker_high_scores').select('highScore').eq('userId', user.id).maybeSingle(),
    getFixRequests({ requestedBy: user.id }),
  ])
  const { xp, streak } = await getLearnStats(user, modules)

  const year = todayKey().slice(0, 4)
  const daysOff = (holidays ?? []).reduce((n, h) => n + daysBetween(h.startDate, h.endDate).filter(d => d.startsWith(year)).length, 0)
  const done = modules.filter(m => m.completed).length
  const openFixes = fixes.filter(f => f.status !== 'done').length
  const venue = VENUES.find(v => v.key === venueFromText(user.site))
  const fmt = new Intl.NumberFormat('en-GB')
  const time = tenure(user.createdAt)

  const stats = [
    { value: fmt.format(xp), label: 'XP' },
    { value: String(badges ?? 0), label: 'Badges' },
    { value: String(streak), label: 'Day streak' },
    time,
  ]

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative mx-auto w-full max-w-[720px] lg:mx-0 lg:max-w-none">
        <header className="px-5 pb-4 pt-[max(calc(env(safe-area-inset-top)+8px),24px)] lg:px-8 lg:pt-10">
          <div className="flex items-start">
            <h1 className="title-shadow lg:title-shadow-lg font-display text-[58px] font-black leading-[54px] text-gl-fg [--title-shadow:rgb(var(--rgb-garrison-pink))] lg:text-[80px] lg:leading-[76px]">
              YOU
            </h1>
            <VenueStickers className="-mt-6 ml-auto lg:ml-5" />
          </div>
          <p className="mt-2 hidden text-base text-gl-muted lg:block">Your stuff, settings and the staff handbook</p>
        </header>

        <Columns>
          <Column>
            <Surface className="flex flex-col gap-4 rounded-[22px] p-[18px]">
              <div className="flex items-center gap-3.5">
                <Avatar name={user.name} className="size-[60px] text-xl" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-xl font-bold tracking-[-0.02em] text-gl-fg">{user.name}</span>
                  <span className="truncate text-sm text-gl-muted">{ROLE_LABEL[user.role] ?? user.role}</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {venue ? (
                  <span className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-raised px-3 py-1.5 text-[13px] font-medium text-gl-fg">
                    <img src={venue.sticker} alt="" width={18} height={18} className="size-[18px] max-w-none" />
                    {venue.name}
                  </span>
                ) : (
                  VENUES.map(v => (
                    <span
                      key={v.key}
                      className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-raised px-3 py-1.5 text-[13px] font-medium text-gl-fg"
                    >
                      <img src={v.sticker} alt="" width={18} height={18} className="size-[18px] max-w-none" />
                      {v.name}
                    </span>
                  ))
                )}
              </div>
              <div className="grid grid-cols-4 gap-2 border-t border-gl-hairline pt-4">
                {stats.map(s => (
                  <span key={s.label} className="flex flex-col">
                    <span className="font-display text-[26px] font-black leading-7 text-gl-fg"><PopNumber value={s.value} /></span>
                    <span className="text-xs text-gl-muted">{s.label}</span>
                  </span>
                ))}
              </div>
            </Surface>

            <div className="hidden flex-col gap-3 lg:flex">
              {isManager && <ManageLink />}
              <LogOutButton />
            </div>
          </Column>
          <Column>
            {/* Figma: You · with Safety & me (136:551). Contacts, documents and sign-offs join in phases 4 and 5. */}
            <section>
              <SectionLabel className="text-gl-red">Safety &amp; me</SectionLabel>
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  <Row href="/you/privacy" icon={<ShieldCheck />} tone="bg-gl-red/[0.16] text-gl-red" label="Privacy & my data" value="What we keep and why" />
                </ul>
              </Surface>
            </section>
            <section>
              <SectionLabel className="text-gl-you">Your stuff</SectionLabel>
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {cashUpVenuesFor(user).length > 0 && (
                    <Row href="/cash-up" icon={<Coins />} tone="bg-gl-green/[0.16] text-gl-green" label="Cash up" value="Count a till" />
                  )}
                  <Row
                    href="/holidays"
                    icon={<CalendarDays />}
                    tone="bg-gl-green/[0.16] text-gl-green"
                    label="Time off"
                    value={`${daysOff} days this year`}
                  />
                  <Row
                    href="/training/courses"
                    icon={<GraduationCap />}
                    tone="bg-gl-learn/[0.16] text-gl-learn"
                    label="Training"
                    value={`${done} of ${modules.length}`}
                  />
                  <Row
                    href="/achievements"
                    icon={<Award />}
                    tone="bg-garrison-cyan/[0.16] text-garrison-cyan"
                    label="Badges"
                    value={String(badges ?? 0)}
                  />
                  <Row
                    href="/games"
                    icon={<Gamepad2 />}
                    tone="bg-gl-calendar/[0.16] text-gl-calendar"
                    label="Game scores"
                    value={scores ? `${scores.highScore} floors` : undefined}
                  />
                  <Row
                    href="/fix"
                    icon={<Wrench />}
                    tone="bg-gl-red/[0.16] text-gl-red"
                    label="My fix requests"
                    value={openFixes ? `${openFixes} open` : undefined}
                  />
                  <Row href="/handbook" icon={<BookOpen />} tone="bg-gl-amber/[0.16] text-gl-amber" label="Staff handbook" />
                  <Row href="/businesses" icon={<Building2 />} tone="bg-gl-raised text-gl-muted" label="Business info" />
                  <Row href="/app-feedback" icon={<MessageSquare />} tone="bg-gl-manage/[0.2] text-gl-manage" label="App feedback" />
                </ul>
              </Surface>
            </section>

            <div className="flex flex-col gap-6 lg:hidden">
              {isManager && <ManageLink />}
              <LogOutButton />
            </div>
          </Column>
          <Column className="hidden lg:flex">
            <HandbookColumn />
          </Column>
        </Columns>
      </div>
    </div>
  )
}
