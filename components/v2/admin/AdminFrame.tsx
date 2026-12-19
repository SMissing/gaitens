import type { ReactNode } from 'react'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs'

const TABS = [
  { label: 'Accounts', href: '/manage/admin', exact: true },
  { label: 'Venues', href: '/manage/admin/venues' },
  { label: 'Access log', href: '/manage/admin/access-log' },
  { label: 'Requests', href: '/manage/admin/requests' },
]

/** Figma: Admin · Accounts (152:711) and Admin · Access log (152:899). Admins only. */
export function AdminFrame({ subtitle, action, children }: { subtitle: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Admin"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          titleClassName="text-[46px] leading-[43px]"
          action={action}
        >
          <p className="-mt-3 whitespace-pre px-5 pb-4 text-[15px] text-gl-muted lg:px-8">{subtitle}</p>
        </SubPageHeader>
        <div className="stagger-in flex flex-col gap-[22px] px-4 pb-10 lg:px-8">
          <SegmentedTabs tabs={TABS} className="[&_a]:text-xs" />
          {children}
        </div>
      </div>
    </div>
  )
}
