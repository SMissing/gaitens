'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { isFullScreenRoute, isV2Route } from '@/lib/v2/routes'
import { Sidebar } from './Sidebar'
import { TabBar } from './TabBar'
import { QuickActionsSheet } from './QuickActionsSheet'
import { isManagerRole } from './nav'

export interface ShellUser {
  name: string
  role: string
  site: string | null
}

/**
 * App chrome for V2 routes: tab bar on phone, sidebar on desktop, Quick actions sheet.
 * Legacy routes render untouched (they keep the old dock, see LegacyOnly).
 */
export function V2Shell({ user, children }: { user: ShellUser | null; children: ReactNode }) {
  const pathname = usePathname()
  const v2 = isV2Route(pathname)
  const [quickOpen, setQuickOpen] = useState(false)
  const openQuick = useCallback(() => setQuickOpen(true), [])
  const closeQuick = useCallback(() => setQuickOpen(false), [])

  // The server sets the class for the first paint; keep it in sync on client navigation
  useEffect(() => {
    document.body.classList.toggle('v2-page', v2)
  }, [v2])

  useEffect(() => setQuickOpen(false), [pathname])

  // Maintenance accounts only have their dashboard, so they get no navigation; games play full screen
  const showNav = v2 && user != null && user.role !== 'maintenance' && !isFullScreenRoute(pathname)

  if (!showNav) return <>{children}</>

  return (
    <>
      <Sidebar user={user} showManage={isManagerRole(user.role)} onQuickActions={openQuick} />
      <div className="pb-[calc(70px+max(env(safe-area-inset-bottom),12px))] lg:pb-0 lg:pl-[240px] print:p-0">{children}</div>
      <TabBar userName={user.name} onQuickActions={openQuick} />
      <QuickActionsSheet open={quickOpen} onClose={closeQuick} />
    </>
  )
}

/** Renders legacy-only chrome (old dock, watermark, backdrop) on routes not yet rebuilt. */
export function LegacyOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  return isV2Route(pathname) ? null : <>{children}</>
}
