'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { KIND_LABEL, REQUEST_STATUSES, STATUS_LABEL, type DataRequest, type RequestStatus } from '@/lib/v2/data-requests-shared'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { Sheet } from '@/components/v2/ui/Sheet'
import { ChoiceGroup } from '@/components/v2/ui/Choice'
import { Field, TextArea } from '@/components/v2/ui/form'

const STATUS_TONE: Record<RequestStatus, string> = {
  open: 'bg-gl-amber/[0.14] text-gl-amber',
  in_progress: 'bg-garrison-cyan/[0.14] text-garrison-cyan',
  done: 'bg-gl-green/[0.14] text-gl-green',
}

const fmt = (d: string | Date) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export interface RequestRow extends DataRequest {
  due: string
  overdue: boolean
}

export function RequestsList({ requests }: { requests: RequestRow[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = requests.find(r => r.id === openId) ?? null
  const active = requests.filter(r => r.status !== 'done')
  const done = requests.filter(r => r.status === 'done')

  const list = (rows: RequestRow[]) => (
    <Surface>
      <ul className="divide-y divide-gl-hairline">
        {rows.map(r => (
          <li key={r.id}>
            <button type="button" onClick={() => setOpenId(r.id)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-white/[0.03]">
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-gl-fg">{KIND_LABEL[r.kind]}</span>
                <span className="truncate text-[13px] text-gl-muted">{`${r.userName}  ·  ${fmt(r.createdAt)}`}</span>
                <span className="flex gap-1">
                  <span className={cn('rounded-full px-2 py-1 text-[11px] font-semibold', STATUS_TONE[r.status])}>{STATUS_LABEL[r.status]}</span>
                  {r.status !== 'done' && (
                    <span className={cn('rounded-full px-2 py-1 text-[11px] font-semibold', r.overdue ? 'bg-gl-red/[0.14] text-gl-red' : 'bg-gl-subtle/[0.14] text-gl-subtle')}>
                      {r.overdue ? `Overdue since ${fmt(r.due)}` : `Reply by ${fmt(r.due)}`}
                    </span>
                  )}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
            </button>
          </li>
        ))}
      </ul>
    </Surface>
  )

  return (
    <>
      <section>
        <SectionLabel className="text-gl-you">Open</SectionLabel>
        {active.length ? list(active) : <Surface className="px-4 py-6 text-center text-sm text-gl-muted">Nothing waiting.</Surface>}
      </section>
      {done.length > 0 && (
        <section>
          <SectionLabel className="text-gl-muted">Done</SectionLabel>
          {list(done)}
        </section>
      )}
      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open ? KIND_LABEL[open.kind] : ''}>
        {open && <RequestEditor key={open.id} request={open} onDone={() => setOpenId(null)} />}
      </Sheet>
    </>
  )
}

function RequestEditor({ request, onDone }: { request: RequestRow; onDone: () => void }) {
  const router = useRouter()
  const [status, setStatus] = useState<RequestStatus>(request.status)
  const [response, setResponse] = useState(request.response ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/data-requests/${request.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, response }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) return setError(body.error ?? 'Could not save')
      router.refresh()
      onDone()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-2">
      <p className="text-sm text-gl-muted">{`${request.userName}  ·  ${fmt(request.createdAt)}  ·  reply by ${fmt(request.due)}`}</p>
      <p className="whitespace-pre-wrap rounded-[14px] bg-gl-raised px-3.5 py-3 text-[15px] leading-[1.45] text-gl-fg">{request.details}</p>
      <ChoiceGroup label="Status" options={REQUEST_STATUSES.map(s => ({ value: s, label: STATUS_LABEL[s] }))} value={status} onChange={setStatus} />
      <Field label="Reply" hint="They see this on their Privacy page.">
        <TextArea rows={4} maxLength={2000} value={response} onChange={e => setResponse(e.target.value)} />
      </Field>
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
    </div>
  )
}
