import Link from 'next/link'
import { Lock } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { logAccess } from '@/lib/v2/access-log'
import { createServerClient } from '@/lib/db'
import { cn } from '@/lib/utils'
import type { AnonymousReport, Grievance } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { ReportsInbox, type InboxItem } from '@/components/v2/manage/ReportsInbox'

/** Anonymous reports come in as "[Topic · Venue]\n\nmessage" from the V2 form; older ones are plain text. */
function splitReport(note: string) {
  const m = /^\[([^\]]+)\]\s*\n+([\s\S]*)$/.exec(note.trim())
  return m ? { title: m[1], body: m[2] } : { title: note.split('\n')[0].slice(0, 80), body: note }
}

export default async function ReportsPage({ searchParams }: { searchParams: { tab?: string } }) {
  const user = await requireAdmin()
  await logAccess(user, { resource: 'reports', venue: null })
  const supabase = createServerClient()
  const tab = searchParams.tab === 'grievances' ? 'grievances' : 'reports'

  const [{ data: reports }, { data: grievances }] = await Promise.all([
    supabase.from('anonymous_reports').select('*').order('createdAt', { ascending: false }),
    supabase.from('grievances').select('*, user:users!grievances_userId_fkey(name, site)').order('createdAt', { ascending: false }),
  ])

  const reportItems: InboxItem[] = ((reports ?? []) as AnonymousReport[]).map(r => {
    const { title, body } = splitReport(r.note)
    return {
      id: r.id,
      kind: 'report',
      title,
      preview: body.replace(/\s+/g, ' ').slice(0, 60),
      status: r.status,
      createdAt: r.createdAt,
      from: null,
      details: [
        { label: 'What happened', value: body },
        { label: 'When', value: new Date(r.reportDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) },
      ],
    }
  })

  const grievanceItems: InboxItem[] = ((grievances ?? []) as (Grievance & { user: { name: string; site: string | null } | null })[]).map(g => ({
    id: g.id,
    kind: 'grievance',
    title: g.subject,
    preview: g.content.replace(/\s+/g, ' ').slice(0, 60),
    status: g.status,
    createdAt: g.createdAt,
    from: g.user ? [g.user.name, g.user.site].filter(Boolean).join(', ') : g.employeeName,
    details: [
      { label: 'What happened', value: g.content },
      { label: 'How it relates to their work', value: g.relatesToEmployment },
      { label: 'What would put it right', value: g.howToResolve },
      { label: 'Anyone else involved', value: g.otherParties },
      { label: 'Done so far', value: g.whatHasBeenDone },
    ],
  }))

  const counts = {
    reports: reportItems.filter(i => i.status !== 'resolved').length,
    grievances: grievanceItems.filter(i => i.status !== 'resolved').length,
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Reports"
          backHref="/manage"
          backLabel="Back to Manage"
          accent="rgb(var(--rgb-bassment-violet))"
          action={
            <span className="flex items-center gap-1.5 rounded-full border border-gl-hairline bg-gl-surface px-3 py-1.5 text-xs text-gl-muted">
              <Lock className="size-3.5" /> Admins only
            </span>
          }
        >
          <nav className="mx-4 mb-[18px] flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px] lg:mx-8">
            {([
              ['reports', 'Anonymous'],
              ['grievances', 'Grievances'],
            ] as const).map(([key, label]) => (
              <Link
                key={key}
                href={`/manage/reports?tab=${key}`}
                scroll={false}
                aria-current={tab === key ? 'page' : undefined}
                className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-[9px] py-2 text-sm font-semibold', tab === key ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted')}
              >
                {label}
                {counts[key] > 0 && <span className="opacity-60">{counts[key]}</span>}
              </Link>
            ))}
          </nav>
        </SubPageHeader>
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <ReportsInbox key={tab} items={tab === 'reports' ? reportItems : grievanceItems} />
        </div>
      </div>
    </div>
  )
}
