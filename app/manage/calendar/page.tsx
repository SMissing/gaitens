import { requireManager } from '@/lib/auth'
import { getTeamMeetings } from '@/lib/v2/meetings-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { ManagementDiary } from '@/components/v2/manage/ManagementDiary'

/** Manage · Calendar: replaces the legacy /manager/management-calendar on the same table. */
export default async function ManagementCalendarPage() {
  const user = await requireManager()
  const meetings = await getTeamMeetings()

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[1100px]">
        <SubPageHeader title="Diary" kicker="Manage" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-violet))" />
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <ManagementDiary
            isAdmin={user.role === 'admin'}
            meetings={meetings.map(m => ({ id: m.id, title: m.title, startsAt: m.startsAt, location: m.location }))}
          />
        </div>
      </div>
    </div>
  )
}
