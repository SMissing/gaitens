import { requireAuth } from '@/lib/auth'
import { getDataRequests, KIND_LABEL, STATUS_LABEL } from '@/lib/v2/data-requests'
import { RETENTION_MONTHS } from '@/lib/v2/access-log'
import { cn } from '@/lib/utils'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { DataRequestForm } from '@/components/v2/privacy/DataRequestForm'

export const metadata = { title: 'Privacy & my data' }

/**
 * DRAFT for review before release: the wording below describes what the portal stores today,
 * but it has not been checked by whoever handles data protection for Gaitens. Keep it plain.
 */
const KEEP: { title: string; body: string }[] = [
  { title: 'Your account', body: 'Your name, venue, role and 4 digit code, so you can sign in and see the right things.' },
  { title: 'Work records', body: 'Time off, training progress, badges, cash ups and maintenance hours you log.' },
  { title: 'Things you send', body: 'Reports, ideas, shoutouts and app feedback. Anonymous reports do not store your name.' },
  { title: 'Refusals you log', body: 'Your name and the time go with every refusal. These are kept for licensing checks.' },
  { title: 'Management records', body: 'Managers and admins may keep notes such as disciplinaries. You can ask for a copy.' },
  { title: 'Who opened what', body: `When a manager opens private information about you, it is logged. The log is kept for ${RETENTION_MONTHS} months and only admins see it.` },
]

const STATUS_TONE = { open: 'text-gl-amber', in_progress: 'text-garrison-cyan', done: 'text-gl-green' } as const

/** Figma: You → Safety & me → Privacy & my data (136:737). "What we keep and why". */
export default async function PrivacyPage() {
  const user = await requireAuth()
  const requests = await getDataRequests({ userId: user.id })

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Privacy"
          backHref="/you"
          backLabel="Back to You"
          accent="rgb(var(--rgb-spirits-magenta))"
          titleClassName="text-[46px] leading-[43px]"
        >
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">What we keep and why</p>
        </SubPageHeader>

        <div className="stagger-in flex flex-col gap-[22px] px-4 pb-10 lg:px-8">
          <section>
            <SectionLabel className="text-gl-you">What we keep</SectionLabel>
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {KEEP.map(k => (
                  <li key={k.title} className="flex flex-col gap-1 px-4 py-3">
                    <p className="text-[15px] font-semibold text-gl-fg">{k.title}</p>
                    <p className="text-sm leading-[1.4] text-gl-muted">{k.body}</p>
                  </li>
                ))}
              </ul>
            </Surface>
          </section>

          <section>
            <SectionLabel className="text-gl-you">Your rights</SectionLabel>
            <Surface className="flex flex-col gap-2 px-4 py-3.5 text-sm leading-[1.45] text-gl-muted">
              <p>You can ask for a copy of what we hold about you, ask us to correct it, or ask us to delete it where we don&apos;t need to keep it.</p>
              <p>We reply within one month. If you are unhappy with our answer you can complain to the Information Commissioner&apos;s Office (ico.org.uk).</p>
            </Surface>
          </section>

          <section>
            <SectionLabel className="text-gl-you">Ask about your data</SectionLabel>
            <DataRequestForm />
          </section>

          {requests.length > 0 && (
            <section>
              <SectionLabel className="text-gl-you">Your requests</SectionLabel>
              <Surface>
                <ul className="divide-y divide-gl-hairline">
                  {requests.map(r => (
                    <li key={r.id} className="flex flex-col gap-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[15px] font-semibold text-gl-fg">{KIND_LABEL[r.kind]}</p>
                        <span className={cn('text-[13px] font-semibold', STATUS_TONE[r.status])}>{STATUS_LABEL[r.status]}</span>
                      </div>
                      <p className="text-[13px] text-gl-subtle">
                        {new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                      {r.response && <p className="mt-1 rounded-xl bg-gl-raised px-3 py-2 text-sm text-gl-fg">{r.response}</p>}
                    </li>
                  ))}
                </ul>
              </Surface>
            </section>
          )}

          <p className="rounded-xl bg-gl-muted/[0.1] px-3 py-2.5 text-[13px] leading-[1.35] text-gl-muted">
            Questions go to the Gaitens admins. You can also ask your venue manager.
          </p>
        </div>
      </div>
    </div>
  )
}
