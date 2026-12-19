import Link from 'next/link'
import { ChevronRight, FileText, Plus } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { getTeamMeetings } from '@/lib/v2/meetings-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Avatar, IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { MeetingDateTile, meetingWhen } from '@/components/v2/manage/MeetingDateTile'

/** Figma: Manage · Meetings (73:993). */
export default async function MeetingsPage() {
  await requireManager()
  const all = await getTeamMeetings()
  const now = new Date().toISOString()
  const upcoming = all.filter(m => m.startsAt >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const past = all.filter(m => m.startsAt < now)
  const [next, ...later] = upcoming

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Meetings"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          action={
            <Link href="/manage/meetings/new" className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
              <Plus className="size-4" />
              New
            </Link>
          }
        />
        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          <section>
            <SectionLabel className="text-gl-you">Next up</SectionLabel>
            {next ? (
              <Surface className="flex flex-col gap-3.5 rounded-[22px] p-4">
                <div className="flex items-center gap-3">
                  <MeetingDateTile iso={next.startsAt} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-lg font-bold text-gl-fg">{next.title}</span>
                    <span className="truncate text-[13px] text-gl-muted">{meetingWhen(next.startsAt, next.durationMinutes, next.location)}</span>
                  </span>
                </div>
                {next.agenda.length > 0 && (
                  <ol className="flex flex-col gap-1.5 rounded-[14px] bg-gl-ink/60 p-3.5">
                    {next.agenda.map((item, i) => (
                      <li key={i} className="flex gap-3 text-[15px] text-gl-fg">
                        <span className="w-4 shrink-0 text-gl-subtle">{i + 1}</span>
                        {item}
                      </li>
                    ))}
                  </ol>
                )}
                <div className="flex items-center justify-between gap-3">
                  <span className="flex -space-x-2">
                    {next.attendees.slice(0, 5).map(a => (
                      <Avatar key={a.userId} name={a.name} className="size-8 text-[10px] ring-2 ring-gl-surface" />
                    ))}
                  </span>
                  <Link href={`/meetings/${next.id}`} className="rounded-full bg-gl-fg px-4 py-2 text-sm font-semibold text-gl-ink">
                    Open agenda
                  </Link>
                </div>
              </Surface>
            ) : (
              <Surface className="px-4 py-5 text-[15px] text-gl-muted">Nothing booked. Start one with New.</Surface>
            )}
          </section>

          {later.length > 0 && (
            <section>
              <SectionLabel className="text-gl-manage">Coming up</SectionLabel>
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {later.map(m => (
                    <li key={m.id}>
                      <Link href={`/meetings/${m.id}`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
                        <MeetingDateTile iso={m.startsAt} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[15px] font-semibold text-gl-fg">{m.title}</span>
                          <span className="truncate text-xs text-gl-muted">{meetingWhen(m.startsAt, m.durationMinutes, m.location)}</span>
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Surface>
            </section>
          )}

          {past.length > 0 && (
            <section>
              <SectionLabel className="text-gl-learn">Past</SectionLabel>
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {past.map(m => {
                    const came = m.attendees.filter(a => a.attended).length
                    return (
                      <li key={m.id}>
                        <Link href={`/meetings/${m.id}`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
                          <IconTile className="bg-gl-raised text-gl-muted">
                            <FileText />
                          </IconTile>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-[15px] font-semibold text-gl-fg">{m.title}</span>
                            <span className="truncate text-xs text-gl-muted">
                              {[new Date(m.startsAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), came ? `${came} attended` : null]
                                .filter(Boolean)
                                .join('  ·  ')}
                            </span>
                          </span>
                          {m.minutes ? (
                            <span className="shrink-0 rounded-full bg-gl-green/[0.14] px-2.5 py-1 text-[11px] font-semibold text-gl-green">Minutes</span>
                          ) : (
                            <span className="shrink-0 rounded-full bg-gl-raised px-2.5 py-1 text-[11px] font-semibold text-gl-subtle">No notes</span>
                          )}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </Surface>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
