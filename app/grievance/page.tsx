import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'

/** V2: grievances are raised from Report something and reviewed in Manage · Reports. */
export default async function GrievancePage() {
  const user = await requireAuth()
  redirect(user.role === 'admin' ? '/manage/reports?tab=grievances' : '/anonymous-report')
}
