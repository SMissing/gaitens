import { requireManager } from '@/lib/auth'
import { getWeeklyJobs } from '@/lib/v2/weekly-jobs-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { WeeklyJobsEditor } from '@/components/v2/manage/WeeklyJobsEditor'

/** Manage › Weekly jobs (Figma notes "Weekly jobs that need doing list", "Edit jobs for maintenance"). */
export default async function MaintenanceJobsPage() {
  await requireManager()
  const { jobs } = await getWeeklyJobs({ includeInactive: true })

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Weekly jobs" backHref="/manage" backLabel="Back to Manage" accent="rgb(var(--rgb-bassment-violet))" compact>
          <p className="-mt-3 px-5 pb-3 text-[15px] text-gl-muted lg:px-8">
            The jobs maintenance tick off every week. They show on Maintenance › Today and reset each Monday.
          </p>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <WeeklyJobsEditor jobs={jobs} />
        </div>
      </div>
    </div>
  )
}
