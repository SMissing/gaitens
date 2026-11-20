import { requireAuth } from '@/lib/auth'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { QrScanner } from '@/components/v2/checkpoints/QrScanner'

/** Quick actions · Scan a Checkpoint. */
export default async function ScanPage() {
  await requireAuth()
  return (
    <ManageFrame
      title="Scan a check"
      closeHref="/dashboard"
      kicker="Quick actions"
      accent="rgb(var(--rgb-bassment-violet))"
      subtitle="Scan the QR code at the check station."
    >
      <QrScanner />
    </ManageFrame>
  )
}
