'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ago } from '@/lib/v2/format'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'

type Status = 'submitted' | 'in_review' | 'resolved'

export interface InboxItem {
  id: string
  kind: 'report' | 'grievance'
  title: string
  preview: string
  status: Status
  createdAt: string
  /** Label/value pairs shown in the detail sheet */
  details: { label: string; value: string }[]
  from: string | null
}

const STATUS: Record<Status, { label: string; className: string }> = {
  submitted: { label: 'New', className: 'bg-gl-amber/[0.16] text-gl-amber' },
  in_review: { label: 'In review', className: 'bg-gl-learn/[0.16] text-gl-learn' },
  resolved: { label: 'Resolved', className: 'bg-gl-green/[0.14] text-gl-green' },
}

function Detail({ item, onDone }: { item: InboxItem; onDone: () => void }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function setStatus(status: Status) {
    setBusy(true)
    setError(false)
    const url = item.kind === 'report' ? `/api/anonymous-reports/${item.id}` : `/api/grievances/${item.id}`
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(true)
    router.refresh()
    onDone()
  }

  return (
    <div className="flex flex-col gap-4 px-1">
      <span className={cn('self-start rounded-full px-2.5 py-1 text-xs font-semibold', STATUS[item.status].className)}>{STATUS[item.status].label}</span>
      <h2 id="inbox-title" className="text-xl font-bold tracking-[-0.02em] text-gl-fg">
        {item.title}
      </h2>
      <p suppressHydrationWarning className="-mt-2 text-[13px] text-gl-muted">
        {[item.from ?? 'Anonymous', ago(item.createdAt)].join('  ·  ')}
      </p>
      {item.details.map(d => (
        <div key={d.label} className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-gl-subtle">{d.label}</span>
          <p className="whitespace-pre-line text-[15px] leading-[22px] text-gl-fg/90">{d.value}</p>
        </div>
      ))}
      {error && <p className="text-[13px] text-gl-red">That didn&apos;t save. Try again.</p>}
      <div className="grid grid-cols-3 gap-2 pt-1">
        {(Object.keys(STATUS) as Status[]).map(s => (
          <button
            key={s}
            type="button"
            disabled={busy || s === item.status}
            onClick={() => setStatus(s)}
            className={cn(
              'rounded-[12px] px-2 py-3 text-sm font-semibold transition-colors',
              s === item.status ? 'bg-gl-fg text-gl-ink' : 'bg-gl-raised text-gl-fg hover:bg-white/15 disabled:opacity-60'
            )}
          >
            {STATUS[s].label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Manage · Reports: anonymous reports and formal grievances, admins only. */
export function ReportsInbox({ items }: { items: InboxItem[] }) {
  const [filter, setFilter] = useState<Status | 'open'>('open')
  const [openId, setOpenId] = useState<string | null>(null)
  const shown = items.filter(i => (filter === 'open' ? i.status !== 'resolved' : i.status === filter))
  const open = items.find(i => i.id === openId) ?? null

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        {([
          ['open', 'Open'],
          ['resolved', 'Resolved'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={cn('rounded-full border px-3.5 py-[7px] text-[13px] font-semibold', filter === key ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg')}
          >
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <Surface className="px-4 py-5 text-[15px] text-gl-muted">Nothing here.</Surface>
      ) : (
        <Surface>
          <ul className="divide-y divide-gl-hairline">
            {shown.map(i => (
              <li key={i.id}>
                <button type="button" onClick={() => setOpenId(i.id)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-semibold text-gl-fg">{i.title}</span>
                    <span suppressHydrationWarning className="truncate text-[13px] text-gl-muted">
                      {[i.from ?? 'Anonymous', ago(i.createdAt), i.preview].join('  ·  ')}
                    </span>
                  </span>
                  <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold', STATUS[i.status].className)}>{STATUS[i.status].label}</span>
                  <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                </button>
              </li>
            ))}
          </ul>
        </Surface>
      )}
      <Sheet open={open != null} onClose={() => setOpenId(null)} labelledBy="inbox-title" header={<span />}>
        {open && <Detail key={`${open.id}-${open.status}`} item={open} onDone={() => setOpenId(null)} />}
      </Sheet>
    </div>
  )
}
