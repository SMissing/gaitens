'use client'

/* eslint-disable @next/next/no-img-element -- brand mark exported from Figma */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Avatar, GridIcon } from '@/components/v2/ui/primitives'
import { MANAGE_TAB, TABS, isTabActive, type NavTab } from './nav'

const ROLE_LABEL: Record<string, string> = {
  staff: 'Staff',
  manager: 'Manager',
  admin: 'Admin',
  maintenance: 'Maintenance',
}

function NavLink({ tab, pathname }: { tab: NavTab; pathname: string }) {
  const active = isTabActive(tab, pathname)
  const Icon = tab.icon
  return (
    <Link
      href={tab.href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3 py-[11px] text-[15px] font-semibold transition-colors',
        active ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted hover:bg-white/[0.04] hover:text-gl-fg'
      )}
    >
      <Icon className="size-5" />
      {tab.label}
    </Link>
  )
}

/** Figma: Desktop sidebar (Desktop · Home, 240 wide). Same five items as the tab bar. */
export function Sidebar({
  user,
  showManage,
  onQuickActions,
}: {
  user: { name: string; role: string; site: string | null }
  showManage: boolean
  onQuickActions: () => void
}) {
  const pathname = usePathname() ?? ''

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[240px] print:!hidden flex-col gap-1.5 border-r border-gl-hairline bg-[#0e0e0e]/[0.85] px-4 pb-6 pt-7 backdrop-blur-md lg:flex">
      <Link href="/dashboard" className="flex items-center gap-2.5 px-2 pb-[22px]">
        <img src="/v2/brand-bulldog.png" alt="" width={34} height={34} className="size-[34px]" />
        <span className="font-display text-xl font-black text-gl-fg">GAITENS LEISURE</span>
        <span aria-hidden className="size-1.5 rounded-full bg-gl-yellow" />
      </Link>

      {TABS.map(tab => (
        <NavLink key={tab.key} tab={tab} pathname={pathname} />
      ))}

      <button
        type="button"
        onClick={onQuickActions}
        className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gl-yellow p-3 text-[15px] font-semibold text-gl-ink transition-[filter] hover:brightness-95"
      >
        <GridIcon />
        Quick actions
      </button>

      {showManage && (
        <>
          <p className="px-3 pb-1 pt-[18px] font-display text-xs font-bold uppercase tracking-[0.1em] text-gl-subtle">
            Managers
          </p>
          <NavLink tab={MANAGE_TAB} pathname={pathname} />
        </>
      )}

      <div className="flex-1" />

      <Link href="/you" className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface py-2.5 pl-2.5 pr-3 transition-colors hover:bg-gl-raised">
        <Avatar name={user.name} className="size-9 text-[13px]" />
        <div className="flex min-w-0 flex-col gap-px">
          <span className="truncate text-sm font-semibold text-gl-fg">{user.name}</span>
          <span className="truncate text-xs text-gl-muted">
            {[ROLE_LABEL[user.role] ?? user.role, user.site].filter(Boolean).join(' · ')}
          </span>
        </div>
      </Link>
    </aside>
  )
}
