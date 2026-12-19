import { Download, Eye, FileText, Pencil } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { describeAccess, getAccessLog, RETENTION_MONTHS, type AccessEntry } from '@/lib/v2/access-log'
import { AdminFrame } from '@/components/v2/admin/AdminFrame'
import { IconTile, SectionLabel, Surface } from '@/components/v2/ui/primitives'

export const metadata = { title: 'Admin · Access log' }

const TZ = 'Europe/London'
const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ })

function dayLabel(key: string, today: string, yesterday: string) {
  if (key === today) return 'Today'
  if (key === yesterday) return 'Yesterday'
  return new Date(`${key}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

const ICON: Record<AccessEntry['action'], { icon: JSX.Element; tone: string }> = {
  view: { icon: <Eye />, tone: 'bg-gl-you/[0.16] text-gl-you' },
  download: { icon: <FileText />, tone: 'bg-garrison-cyan/[0.16] text-garrison-cyan' },
  export: { icon: <Download />, tone: 'bg-garrison-cyan/[0.16] text-garrison-cyan' },
  change: { icon: <Pencil />, tone: 'bg-gl-amber/[0.16] text-gl-amber' },
}

/** Figma: Admin · Access log (152:899). Who opened private information, newest first. */
export default async function AccessLogPage() {
  await requireAdmin()
  const entries = await getAccessLog({ limit: 300 })

  const now = new Date()
  const today = dayKey(now.toISOString())
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000).toISOString())
  const groups = new Map<string, AccessEntry[]>()
  for (const e of entries) {
    const k = dayKey(e.createdAt)
    groups.set(k, [...(groups.get(k) ?? []), e])
  }

  return (
    <AdminFrame subtitle="Who opened private information">
      {entries.length === 0 && (
        <Surface className="px-4 py-8 text-center text-sm text-gl-muted">Nothing yet. Views of private pages show up here.</Surface>
      )}
      {[...groups.entries()].map(([key, rows]) => (
        <section key={key}>
          <SectionLabel className="text-gl-you">{dayLabel(key, today, yesterday)}</SectionLabel>
          <Surface>
            <ul className="divide-y divide-gl-hairline">
              {rows.map(e => (
                <li key={e.id} className="flex items-center gap-3 px-3.5 py-3">
                  <IconTile className={ICON[e.action].tone}>{ICON[e.action].icon}</IconTile>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-[15px] font-semibold leading-[1.25] tracking-[-0.01em] text-gl-fg">{describeAccess(e)}</p>
                    <p className="whitespace-pre text-[13px] text-gl-muted">
                      {[
                        new Date(e.createdAt).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }),
                        e.venue ?? 'all venues',
                        e.detail,
                      ]
                        .filter(Boolean)
                        .join('  ·  ')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Surface>
        </section>
      ))}
      <p className="rounded-xl bg-gl-muted/[0.1] px-3 py-2.5 text-[13px] leading-[1.35] text-gl-muted">
        Kept for {RETENTION_MONTHS} months. Only admins can see this log.
      </p>
    </AdminFrame>
  )
}
