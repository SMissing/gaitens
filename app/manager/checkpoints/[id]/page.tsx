import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'
import { requireManager } from '@/lib/auth'
import { createAdminClient } from '@/lib/db'
import { describeWindow, formatClock, type Checkpoint } from '@/lib/v2/checkpoints'
import { getCheckpoints, getRecentScans } from '@/lib/v2/checkpoints-data'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { Surface } from '@/components/v2/ui/primitives'
import { CheckpointStatePill } from '@/components/v2/checkpoints/CheckpointStatePill'
import { CheckpointActions } from '@/components/v2/checkpoints/CheckpointActions'

export default async function CheckpointDetailPage({ params }: { params: { id: string } }) {
  await requireManager()
  const { data } = await createAdminClient().from('checkpoints').select('*').eq('id', params.id).maybeSingle()
  if (!data) notFound()
  const cp = data as Checkpoint
  const [withStatus] = (await getCheckpoints(true)).filter(c => c.id === cp.id)
  const scans = await getRecentScans([cp.id], 30)

  // The QR encodes this deployment's checkpoint URL
  const h = headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'https'}://${h.get('host')}`
  const svg = await QRCode.toString(`${origin}/checkpoint/${cp.token}`, {
    type: 'svg',
    margin: 1,
    color: { dark: '#0A0A0A', light: '#FFFFFF' },
  })

  return (
    <ManageFrame
      title={cp.name}
      closeHref="/manager/checkpoints"
      subtitle={[cp.venue, describeWindow(cp)].filter(Boolean).join('  ·  ')}
    >
      <div className="flex flex-col gap-4">
        {!cp.active && (
          <p className="rounded-xl bg-gl-raised px-3 py-2 text-sm text-gl-muted">
            Archived. Its QR code no longer logs checks.
          </p>
        )}
        {withStatus && cp.active && (
          <div className="flex items-center gap-2 print:hidden">
            <CheckpointStatePill state={withStatus.state} />
            {withStatus.dueAt && (
              <span className="text-sm text-gl-muted">Next due {formatClock(new Date(withStatus.dueAt))}</span>
            )}
          </div>
        )}

        {/* Printable label */}
        <div className="flex flex-col items-center gap-3 rounded-[24px] bg-white p-6 text-center text-[#0A0A0A]">
          <div className="size-[240px] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="font-display text-2xl font-black uppercase leading-7">{cp.name}</p>
          <p className="text-sm">Scan with the Gaitens app: Quick actions, Scan a Checkpoint</p>
        </div>

        <CheckpointActions checkpoint={cp} />

        <section className="print:hidden">
          <h2 className="pb-2.5 pt-2 font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">
            Recent checks
          </h2>
          {scans.length === 0 ? (
            <Surface className="px-4 py-5 text-[15px] text-gl-muted">No checks logged yet.</Surface>
          ) : (
            <Surface>
              <ul className="divide-y divide-gl-hairline">
                {scans.map(s => (
                  <li key={s.id} className="flex flex-col gap-0.5 px-3.5 py-3">
                    <span className="text-[15px] font-semibold text-gl-fg">
                      {new Date(s.scannedAt).toLocaleString('en-GB', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Europe/London',
                      })}
                    </span>
                    <span className="text-[13px] text-gl-muted">{[s.userName, s.note].filter(Boolean).join('  ·  ')}</span>
                  </li>
                ))}
              </ul>
            </Surface>
          )}
        </section>
      </div>
    </ManageFrame>
  )
}
