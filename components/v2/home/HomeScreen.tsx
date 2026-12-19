import type { User } from '@/types/database'
import { getHomeData, type HomeData } from '@/lib/v2/home-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { HomeHeader } from './HomeHeader'
import { NeedsYou, type NeedsYouItem } from './NeedsYou'
import { AtAGlance } from './AtAGlance'
import { ComingUp } from './ComingUp'
import { LatestNews } from './LatestNews'
import { ShoutoutCard } from '@/components/v2/quick/ShoutoutCard'
import { SectionLabel } from '@/components/v2/ui/primitives'
import { ShiftCard } from '@/components/v2/maintenance/ShiftCard'
import { isMaintenanceTeam } from '@/lib/v2/fixes'
import { getMyShifts, getTodaysJobs } from '@/lib/v2/maintenance-data'
import { FirstLoginOnboarding } from '@/components/layout/FirstLoginOnboarding'
import { StayInTheLoop } from '@/components/v2/notifications/StayInTheLoop'
import { getTeamMeetings, type TeamMeeting } from '@/lib/v2/meetings-data'
import { meetingWhen } from '@/components/v2/manage/MeetingDateTile'
import { getEotmSpotlight } from '@/lib/v2/eotm-data'
import { EotmSpotlight } from './EotmSpotlight'
import { PopNumber } from '@/components/v2/ui/PopNumber'

function votingCloses(now: Date) {
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  const daysLeft = last.getDate() - now.getDate()
  if (daysLeft === 0) return 'Voting closes today'
  if (daysLeft < 7) return `Voting closes ${last.toLocaleDateString('en-GB', { weekday: 'long' })}`
  return `Voting closes ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
}

function needsYouItems(data: HomeData, meetings: TeamMeeting[]): NeedsYouItem[] {
  const items: NeedsYouItem[] = []
  for (const m of meetings) {
    const day = new Date(m.startsAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' })
    items.push({
      key: `meeting-${m.id}`,
      title: m.title,
      meta: `${day}  ·  ${meetingWhen(m.startsAt, m.durationMinutes, m.location)}`,
      href: `/meetings/${m.id}`,
      icon: 'meeting',
    })
  }
  const next = data.training.next
  if (next) {
    items.push({
      key: `training-${next.id}`,
      title: next.title,
      meta: [next.required ? 'Required' : 'Training', next.duration ? `${next.duration} min` : null]
        .filter(Boolean)
        .join('  ·  '),
      href: `/training/module/${next.id}`,
      icon: 'training',
      action: 'Start',
    })
  }
  const refresher = data.training.refresher
  if (refresher) {
    const when = new Date(refresher.completedAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    items.push({
      key: `refresher-${refresher.id}`,
      title: refresher.title,
      meta: `Refresher  ·  last done ${when}`,
      href: `/training/module/${refresher.id}`,
      icon: 'training',
      action: 'Refresh',
    })
  }
  for (const notice of data.notices.filter(n => !n.read).slice(0, 2)) {
    items.push({
      key: `notice-${notice.id}`,
      title: notice.title,
      meta: [notice.author ? `Notice from ${notice.author.name.split(' ')[0]}` : 'Notice', 'unread'].join('  ·  '),
      href: `/notices?notice=${notice.id}`,
      icon: 'notice',
    })
  }
  if (!data.hasVoted) {
    items.push({
      key: 'vote',
      title: 'Employee of the month',
      meta: votingCloses(new Date()),
      href: '/employee-of-the-month',
      icon: 'vote',
    })
  }
  return items
}

/**
 * V2 Home tab: "what needs you today".
 * Phone (96:1699): one column. Desktop (113:1814): three 390-wide columns.
 */
export async function HomeScreen({ user }: { user: User }) {
  const now = new Date()
  const [data, meetings, eotm] = await Promise.all([
    getHomeData(user),
    // Team meetings this person is invited to in the next week
    getTeamMeetings({ forUser: user.id, from: now.toISOString() }).then(list =>
      list.filter(m => Date.parse(m.startsAt) < now.getTime() + 7 * 86_400_000).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    ),
    getEotmSpotlight(),
  ])
  // Figma: Home · maintenance on (125:1440). Only for people on the maintenance team.
  const maintenance = isMaintenanceTeam(user) ? await Promise.all([getMyShifts(user, 1), getTodaysJobs()]) : null

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative">
        <HomeHeader unread={data.unreadCount > 0} />
        <div className="grid gap-[22px] px-4 pb-8 lg:grid-cols-[repeat(3,minmax(0,390px))] lg:items-start lg:gap-0 lg:px-[15px] [&>*]:lg:px-4">
          <div className="stagger-in flex flex-col gap-[22px]">
            {maintenance && (
              <ShiftCard
                compact
                shift={maintenance[0].openShift}
                stats={
                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gl-hairline pt-3">
                    {[
                      { v: `${maintenance[1].jobs.filter(j => j.status === 'done').length} / ${maintenance[1].jobs.length}`, l: 'jobs today' },
                      { v: String(maintenance[1].openCount), l: 'open requests' },
                    ].map(s => (
                      <span key={s.l} className="flex flex-col">
                        <span className="font-display text-xl font-black text-gl-fg"><PopNumber value={s.v} /></span>
                        <span className="text-xs text-gl-muted">{s.l}</span>
                      </span>
                    ))}
                  </div>
                }
              />
            )}
            <NeedsYou items={needsYouItems(data, meetings)} />
            <AtAGlance data={data} />
          </div>
          <div className="order-last lg:order-none">
            <LatestNews notices={data.notices} />
          </div>
          <div className="stagger-in flex min-w-0 flex-col gap-[22px]">
            <ComingUp events={data.events} />
            {data.shoutouts.length > 0 && (
              <section>
                <SectionLabel className="text-gl-yellow" aside="All" asideHref="/shoutouts">
                  Shout-outs
                </SectionLabel>
                <div className="flex flex-col gap-2.5">
                  {data.shoutouts.map(s => (
                    <ShoutoutCard key={s.id} shoutout={s} />
                  ))}
                </div>
              </section>
            )}
          </div>
          {/* Last month's winners close out the page; full width under the three columns on desktop */}
          {eotm && (
            <div className="order-last lg:col-span-3 lg:mx-auto lg:mt-[22px] lg:w-full lg:max-w-[600px]">
              <EotmSpotlight spotlight={eotm} />
            </div>
          )}
        </div>
      </div>
      {/* Carried over from the V1 dashboard until they get V2 designs */}
      <FirstLoginOnboarding />
      <StayInTheLoop />
    </div>
  )
}
