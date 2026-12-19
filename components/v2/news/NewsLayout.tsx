import type { ReactNode } from 'react'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs'

const NEWS_TABS = [
  { label: 'Notices', href: '/notices' },
  { label: 'Blog', href: '/blog' },
  { label: 'Photos', href: '/photo-album' },
]

/** Shared frame for the News screens (Figma: News 62:364, Blog 70:804, Photos 70:942). */
export function NewsLayout({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="News" backHref="/dashboard" backLabel="Back to Home" action={action}>
          <div className="px-4 pb-[18px] lg:px-8">
            <SegmentedTabs tabs={NEWS_TABS} />
          </div>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">{children}</div>
      </div>
    </div>
  )
}
