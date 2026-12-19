import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Pencil } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { getTeamMeetings, type TeamMeeting } from '@/lib/v2/meetings-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Avatar, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { MeetingDateTile, meetingWhen } from '@/components/v2/manage/MeetingDateTile'
import { MeetingRegister } from '@/components/v2/manage/MeetingRegister'

function Invited({ meeting }: { meeting: TeamMeeting }) {
  return (
    <section>
      <SectionLabel className="text-gl-manage">{`Invited  ·  ${meeting.attendees.length}`}</SectionLabel>
      <div className="flex flex-wrap gap-2">
        {meeting.attendees.map(a => (
          <span key={a.userId} className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-surface py-1 pl-1 pr-3 text-sm text-gl-fg">
            <Avatar name={a.name} className="size-6 text-[9px]" />
            {a.name}
          </span>
        ))}
      </div>
    </section>
  )
}

/** A team meeting: for the people invited, and for managers to run the register and minutes. */
export default async function MeetingPage({ params }: { params: { id: string } }) {
  const user = await requireAuth()
  const [meeting] = await getTeamMeetings({ id: params.id })
  if (!meeting) notFound()
  const isManager = user.role === 'manager' || user.role === 'admin'
  if (!isManager && !meeting.attendees.some(a => a.userId === user.id)) notFound()
  const started = meeting.startsAt <= new Date().toISOString()

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title={meeting.title}
          backHref={isManager ? '/manage/meetings' : '/dashboard'}
          backLabel="Back"
          accent="rgb(var(--rgb-bassment-violet))"
          compact
          action={
            isManager && (
              <Link href={`/manage/meetings/${meeting.id}/edit`} className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
                <Pencil className="size-3.5" />
                Edit
              </Link>
            )
          }
        />
        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          <Surface className="flex items-center gap-3 p-3.5">
            <MeetingDateTile iso={meeting.startsAt} />
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] font-semibold text-gl-fg">
                {new Date(meeting.startsAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' })}
              </span>
              <span className="truncate text-[13px] text-gl-muted">{meetingWhen(meeting.startsAt, meeting.durationMinutes, meeting.location)}</span>
            </span>
          </Surface>

          {meeting.agenda.length > 0 && (
            <section>
              <SectionLabel className="text-gl-you">Agenda</SectionLabel>
              <Surface>
                <ol className="divide-y divide-gl-hairline">
                  {meeting.agenda.map((item, i) => (
                    <li key={i} className="flex gap-3 px-3.5 py-3 text-[15px] text-gl-fg">
                      <span className="w-4 shrink-0 text-gl-subtle">{i + 1}</span>
                      {item}
                    </li>
                  ))}
                </ol>
              </Surface>
            </section>
          )}

          {isManager && started ? (
            <MeetingRegister meeting={meeting} />
          ) : (
            <>
              <Invited meeting={meeting} />
              {meeting.minutes && (
                <section>
                  <SectionLabel className="text-gl-learn">Minutes</SectionLabel>
                  <Surface className="whitespace-pre-line p-4 text-[15px] leading-[22px] text-gl-fg/90">{meeting.minutes}</Surface>
                </section>
              )}
              {isManager && <p className="text-xs text-gl-subtle">The register and minutes open once the meeting has started.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
