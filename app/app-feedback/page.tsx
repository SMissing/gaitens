import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { isAppFeedbackITUser } from '@/lib/app-feedback-config'
import type { AppFeedback } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { AppFeedbackScreen } from '@/components/v2/quick/AppFeedbackScreen'

/** Figma: App feedback (71:804). */
export default async function AppFeedbackPage() {
  const user = await requireAuth()
  const { data } = await createServerClient()
    .from('app_feedback')
    .select('*, users(name)')
    .order('createdAt', { ascending: false })

  const items = (data ?? []).map(({ users, ...row }: any) => ({
    ...row,
    submitterName: users?.name ?? 'Team member',
  })) as AppFeedback[]

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="App feedback" backHref="/dashboard" backLabel="Back to Home" accent="rgb(var(--rgb-bassment-orchid))">
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">
            Something broken, or an idea that would make the app easier?
          </p>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <AppFeedbackScreen items={items} userId={user.id} canReply={isAppFeedbackITUser(user.staffCode)} />
        </div>
      </div>
    </div>
  )
}
