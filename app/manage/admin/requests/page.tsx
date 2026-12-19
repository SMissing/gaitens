import { requireAdmin } from '@/lib/auth'
import { dueBy, getDataRequests } from '@/lib/v2/data-requests'
import { logAccess } from '@/lib/v2/access-log'
import { AdminFrame } from '@/components/v2/admin/AdminFrame'
import { RequestsList, type RequestRow } from '@/components/v2/admin/RequestsList'

export const metadata = { title: 'Admin · Requests' }

/** Figma: Admin → Data requests (149:518). Data requests and complaints from staff. */
export default async function AdminRequestsPage() {
  const user = await requireAdmin()
  const [requests] = await Promise.all([getDataRequests(), logAccess(user, { resource: 'data_requests', venue: null })])
  const now = Date.now()
  const rows: RequestRow[] = requests.map(r => {
    const due = dueBy(r.createdAt)
    return { ...r, due: due.toISOString(), overdue: r.status !== 'done' && due.getTime() < now }
  })
  const open = rows.filter(r => r.status !== 'done').length

  return (
    <AdminFrame subtitle={`Data requests and complaints  ·  ${open} open`}>
      <RequestsList requests={rows} />
    </AdminFrame>
  )
}
