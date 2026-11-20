import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { checkStatus, describeWindow, formatClock, type Checkpoint } from '@/lib/v2/checkpoints'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { Surface } from '@/components/v2/ui/primitives'
import { LogCheck } from '@/components/v2/checkpoints/LogCheck'

/** Opened by scanning a checkpoint's QR code (it encodes /checkpoint/<token>). */
export default async function CheckpointPage({ params }: { params: { token: string } }) {
  await requireAuth()
  if (!/^[a-f0-9]{32}$/.test(params.token)) notFound()

  const supabase = createAdminClient()
  const { data } = await supabase.from('checkpoints').select('*').eq('token', params.token).eq('active', true).maybeSingle()
  if (!data) notFound()
  const cp = data as Checkpoint

  const { data: last } = await supabase
    .from('checkpoint_scans')
    .select('scannedAt')
    .eq('checkpointId', cp.id)
    .order('scannedAt', { ascending: false })
    .limit(1)
    .maybeSingle()
  const { state, dueAt } = checkStatus(cp, last?.scannedAt ?? null)

  return (
    <ManageFrame title={cp.name} closeHref="/dashboard" kicker="Checkpoint" accent="rgb(var(--rgb-bassment-violet))" subtitle={[cp.venue, describeWindow(cp)].filter(Boolean).join('  ·  ')}>
      <div className="flex flex-col gap-4">
        <Surface className="flex flex-col gap-1 p-4">
          <span className="text-[13px] text-gl-muted">Last checked</span>
          <span className="text-lg font-semibold text-gl-fg">
            {last ? formatClock(new Date(last.scannedAt)) : 'Not yet today'}
          </span>
          {dueAt && (
            <span className={state === 'late' ? 'text-sm font-semibold text-gl-red' : state === 'due' ? 'text-sm font-semibold text-gl-amber' : 'text-sm text-gl-muted'}>
              {state === 'late' ? `Overdue since ${formatClock(dueAt)}` : state === 'due' ? `Due now (${formatClock(dueAt)})` : `Next due ${formatClock(dueAt)}`}
            </span>
          )}
        </Surface>
        <LogCheck token={cp.token} name={cp.name} />
      </div>
    </ManageFrame>
  )
}
