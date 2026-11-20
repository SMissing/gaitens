/** "Request a fix" shared types and labels (scripts/77-create-maintenance-requests.sql). Client-safe. */

export type FixUrgency = 'low' | 'week' | 'urgent'
export type FixStatus = 'open' | 'booked' | 'done'

export interface FixRequest {
  id: string
  title: string
  venue: string | null
  spot: string | null
  urgency: FixUrgency
  photoUrl: string | null
  status: FixStatus
  bookedFor: string | null
  notes: string | null
  requestedBy: string
  createdAt: string
  updatedAt: string
  doneAt: string | null
  requesterName?: string | null
}

/** Figma: "Whenever / This week / Urgent" on the form, "Low / This week / Urgent" on the list. */
export const URGENCY: Record<FixUrgency, { label: string; listLabel: string; className: string; dot: string }> = {
  low: { label: 'Whenever', listLabel: 'Low', className: 'bg-gl-raised text-gl-muted', dot: 'bg-gl-subtle' },
  week: { label: 'This week', listLabel: 'This week', className: 'bg-gl-amber/[0.16] text-gl-amber', dot: 'bg-gl-amber' },
  urgent: { label: 'Urgent', listLabel: 'Urgent', className: 'bg-gl-red/[0.16] text-gl-red', dot: 'bg-gl-red' },
}

export const FIX_STATUS: Record<FixStatus, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-gl-raised text-gl-muted' },
  booked: { label: 'Booked', className: 'bg-gl-learn/[0.16] text-gl-learn' },
  done: { label: 'Fixed', className: 'bg-gl-green/[0.14] text-gl-green' },
}

/** On the maintenance team: the old maintenance role, or the V2 tick box on a normal account. */
export function isMaintenanceTeam(user: { role: string; isMaintenance?: boolean | null }) {
  return user.role === 'maintenance' || Boolean(user.isMaintenance)
}

/** Who works the requests list: the maintenance team plus managers and admins. */
export function canWorkFixes(user: { role: string; isMaintenance?: boolean | null }) {
  return isMaintenanceTeam(user) || user.role === 'manager' || user.role === 'admin'
}
