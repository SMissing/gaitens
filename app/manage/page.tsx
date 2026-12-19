import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  Award,
  Ban,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  History,
  KeyRound,
  Coins,
  GraduationCap,
  ListChecks,
  Megaphone,
  Newspaper,
  QrCode,
  Receipt,
  Scale,
  ShieldAlert,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { createAdminClient, createServerClient } from '@/lib/db'
import { ROLE_LABEL } from '@/lib/v2/format'
import { getFixRequests } from '@/lib/v2/fixes-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { VenueStickers } from '@/components/v2/home/HomeHeader'
import { Column, Columns } from '@/components/v2/ui/Columns'
import { getApprovals } from '@/lib/v2/approvals-data'
import { canApproveTimeOff } from '@/lib/v2/time-off-approver'
import { FEATURES } from '@/lib/v2/features'
import { ApprovalsList, ApprovalsTabs } from '@/components/v2/manage/ApprovalsPanel'
import { StaffDirectory, type StaffRow } from '@/components/v2/manage/StaffDirectory'
import { PopNumber } from '@/components/v2/ui/PopNumber'

interface Item {
  href: string
  label: string
  icon: ReactNode
  tone: string
  value?: string | number | null
  adminOnly?: boolean
}

function Section({ title, className, items, isAdmin }: { title: string; className: string; items: Item[]; isAdmin: boolean }) {
  const shown = items.filter(i => !i.adminOnly || isAdmin)
  if (shown.length === 0) return null
  return (
    <section>
      <SectionLabel className={className}>{title}</SectionLabel>
      <Surface>
        <ul className="divide-y divide-gl-hairline">
          {shown.map(i => (
            <li key={i.href}>
              <Link href={i.href} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
                <IconTile className={i.tone}>{i.icon}</IconTile>
                <span className="min-w-0 flex-1 truncate text-base font-semibold text-gl-fg">{i.label}</span>
                {i.value != null && i.value !== 0 && <PopNumber value={i.value} className="shrink-0 text-sm text-gl-muted" />}
                <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      </Surface>
    </section>
  )
}

/**
 * Figma: Manage (63:445), and Desktop · Manage (113:2839) at lg, where approvals and the staff
 * list sit beside the tools. Managers only, opened from You and the sidebar.
 */
export default async function ManagePage({ searchParams }: { searchParams: { tab?: string } }) {
  const user = await requireManager()
  const isAdmin = user.role === 'admin'
  const supabase = createServerClient()
  const today = new Date().toISOString().split('T')[0]

  const [{ count: pendingTimeOff }, { count: pendingBadges }, { count: staff }, { count: barred }, fixes, approvals, { data: people }, approvesTimeOff] =
    await Promise.all([
      supabase.from('holiday_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('badge_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('active', true),
      supabase.from('barred_people').select('id', { count: 'exact', head: true }).gte('barEndDate', today),
      getFixRequests({ status: 'open' }),
      // Desktop columns only
      getApprovals(),
      supabase.from('users').select('id, name, role, site, active, isMaintenance').order('name'),
      canApproveTimeOff(user),
    ])
  const openRequests = isAdmin
    ? (await createAdminClient().from('data_requests').select('id', { count: 'exact', head: true }).neq('status', 'done')).count ?? 0
    : 0
  const approvalsTab = searchParams.tab === 'badges' ? 'badges' : 'time-off'
  const waiting = (pendingTimeOff ?? 0) + (pendingBadges ?? 0)

  const reviewHref = (pendingTimeOff ?? 0) > 0 ? '/manage/approvals' : '/manage/approvals?tab=badges'

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px] lg:mx-0 lg:max-w-none">
        <header className="px-5 pb-4 pt-[max(calc(env(safe-area-inset-top)+8px),24px)] lg:px-8 lg:pt-10">
          <div className="flex justify-end pb-2 lg:hidden">
            <span className="rounded-full border border-gl-hairline bg-gl-surface px-3 py-1.5 text-xs text-gl-muted">
              {[ROLE_LABEL[user.role], user.site ?? 'All venues'].join('  ·  ')}
            </span>
          </div>
          <div className="flex items-start">
            <h1 className="title-shadow lg:title-shadow-lg font-display text-[58px] font-black leading-[54px] text-gl-fg [--title-shadow:rgb(var(--rgb-bassment-violet))] lg:text-[80px] lg:leading-[76px]">
              MANAGE
            </h1>
            <VenueStickers className="-mt-6 ml-auto lg:ml-5" />
          </div>
          <p className="mt-2 hidden text-base text-gl-muted lg:block">{[ROLE_LABEL[user.role], user.site ?? 'all venues'].join('  ·  ')}</p>
        </header>

        <Columns>
          <Column>
            <Surface className="flex flex-col gap-3.5 rounded-[22px] p-[18px]">
              <p className="flex items-end gap-3">
                <span className="font-display text-[48px] font-black leading-[46px] text-gl-fg"><PopNumber value={waiting} /></span>
                <span className="pb-1 text-base text-gl-muted">waiting for you</span>
              </p>
              {waiting > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(pendingTimeOff ?? 0) > 0 && (
                    <Link
                      href="/manage/approvals"
                      className="rounded-full bg-gl-green/[0.14] px-3 py-1.5 text-[13px] font-semibold text-gl-green"
                    >
                      {pendingTimeOff} Time off
                    </Link>
                  )}
                  {(pendingBadges ?? 0) > 0 && (
                    <Link
                      href="/manage/approvals?tab=badges"
                      className="rounded-full bg-gl-learn/[0.14] px-3 py-1.5 text-[13px] font-semibold text-gl-learn"
                    >
                      {pendingBadges} Badge requests
                    </Link>
                  )}
                </div>
              )}
              {waiting > 0 && (
                <Link
                  href={reviewHref}
                  className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-center text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95"
                >
                  Review approvals
                </Link>
              )}
              {!approvesTimeOff && (pendingTimeOff ?? 0) > 0 && (
                <p className="text-xs text-gl-subtle">Only the time off approver can approve or decline. You can see who&apos;s off on the calendar.</p>
              )}
            </Surface>

            <Section
              title="People"
              className="text-gl-you"
              isAdmin={isAdmin}
              items={[
                { href: '/manage/staff', label: 'Staff', icon: <Users />, tone: 'bg-gl-learn/[0.16] text-gl-learn', value: staff },
                {
                  href: '/manage/disciplinaries',
                  label: 'Disciplinaries',
                  icon: <Scale />,
                  tone: 'bg-gl-red/[0.16] text-gl-red',
                  adminOnly: true,
                },
                { href: '/manage/badges', label: 'Badges', icon: <Award />, tone: 'bg-garrison-cyan/[0.16] text-garrison-cyan' },
                { href: '/manage/training', label: 'Team training', icon: <GraduationCap />, tone: 'bg-gl-learn/[0.16] text-gl-learn' },
                {
                  href: '/manage/training-content',
                  label: 'Training content',
                  icon: <BookOpen />,
                  tone: 'bg-gl-amber/[0.16] text-gl-amber',
                },
                {
                  href: '/manage/eotm',
                  label: 'Employee of the Month',
                  icon: <Trophy />,
                  tone: 'bg-gl-calendar/[0.16] text-gl-calendar',
                  adminOnly: true,
                },
              ]}
            />

            <Section
              title="Venue"
              className="text-gl-learn"
              isAdmin={isAdmin}
              items={[
                { href: '/cash-up', label: 'Cash up', icon: <Coins />, tone: 'bg-gl-green/[0.16] text-gl-green' },
                { href: '/manage/cash-up', label: 'Cash-up reports', icon: <Receipt />, tone: 'bg-gl-amber/[0.16] text-gl-amber' },
                { href: '/manage/barred', label: 'Barred list', icon: <Ban />, tone: 'bg-gl-red/[0.16] text-gl-red', value: barred },
                { href: '/manage/refusals', label: 'Refusals', icon: <Ban />, tone: 'bg-gl-you/[0.16] text-gl-you' },
                {
                  href: '/maintenance/requests',
                  label: 'Maintenance',
                  icon: <Wrench />,
                  tone: 'bg-gl-amber/[0.16] text-gl-amber',
                  value: fixes.length ? `${fixes.length} open` : null,
                },
                // Hidden for now (lib/v2/features.ts); the page still works at /manager/checkpoints
                ...(FEATURES.checkpoints
                  ? [{ href: '/manager/checkpoints', label: 'Checkpoints', icon: <QrCode />, tone: 'bg-gl-manage/[0.2] text-[#B58CFF]' }]
                  : []),
                { href: '/manage/maintenance-jobs', label: 'Weekly jobs', icon: <ListChecks />, tone: 'bg-gl-green/[0.16] text-gl-green' },
                { href: '/manage/maintenance-log', label: 'Maintenance log', icon: <ClipboardList />, tone: 'bg-gl-raised text-gl-muted' },
                { href: '/manage/maintenance-history', label: 'Job history', icon: <History />, tone: 'bg-gl-raised text-gl-muted' },
                {
                  href: '/manage/maintenance-rota',
                  label: 'Maintenance rota',
                  icon: <CalendarDays />,
                  tone: 'bg-gl-raised text-gl-muted',
                  adminOnly: true,
                },
              ]}
            />
          </Column>

          <Column>
            <section className="hidden flex-col gap-3 lg:flex">
              <SectionLabel className="text-gl-learn">Approvals</SectionLabel>
              <ApprovalsTabs
                tab={approvalsTab}
                basePath="/manage"
                counts={{ timeOff: approvals.timeOff.length, badges: approvals.badges.length }}
              />
              <ApprovalsList
                tab={approvalsTab}
                timeOff={approvals.timeOff.slice(0, 4)}
                badges={approvals.badges.slice(0, 4)}
                canAct={approvesTimeOff}
              />
            </section>

            <Section
              title="Comms"
              className="text-gl-manage"
              isAdmin={isAdmin}
              items={[
                { href: '/manager/notices/post', label: 'Post a notice', icon: <Megaphone />, tone: 'bg-gl-amber/[0.16] text-gl-amber' },
                {
                  href: '/upcoming-events/new',
                  label: 'Add an event',
                  icon: <CalendarDays />,
                  tone: 'bg-gl-calendar/[0.16] text-gl-calendar',
                },
                { href: '/manage/meetings', label: 'Meetings', icon: <Users />, tone: 'bg-gl-learn/[0.16] text-gl-learn' },
                { href: '/manage/calendar', label: 'Management calendar', icon: <CalendarDays />, tone: 'bg-gl-raised text-gl-muted' },
                { href: '/admin/blog', label: 'Blog posts', icon: <Newspaper />, tone: 'bg-gl-you/[0.16] text-gl-you', adminOnly: true },
              ]}
            />

            <Section
              title="Admin"
              className="text-gl-amber"
              isAdmin={isAdmin}
              items={[
                {
                  href: '/manage/admin',
                  label: 'Admin',
                  icon: <KeyRound />,
                  tone: 'bg-gl-yellow/[0.16] text-gl-yellow',
                  value: openRequests ? `${openRequests} requests` : null,
                  adminOnly: true,
                },
                {
                  href: '/manage/reports',
                  label: 'Reports and grievances',
                  icon: <ShieldAlert />,
                  tone: 'bg-gl-red/[0.16] text-gl-red',
                  adminOnly: true,
                },
                {
                  href: '/admin/bardisc',
                  label: 'Disclaimer log',
                  icon: <ClipboardList />,
                  tone: 'bg-gl-raised text-gl-muted',
                  adminOnly: true,
                },
              ]}
            />
          </Column>

          <Column className="hidden lg:flex">
            <section>
              <SectionLabel className="text-gl-manage" aside="Open" asideHref="/manage/staff">
                Staff
              </SectionLabel>
              <StaffDirectory staff={(people ?? []) as StaffRow[]} />
            </section>
          </Column>
        </Columns>
      </div>
    </div>
  )
}
