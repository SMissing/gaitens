import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { HomeScreen } from '@/components/v2/home/HomeScreen'

export default async function DashboardPage() {
  const user = await requireAuth()

  // Maintenance-only accounts work from the maintenance screens (Figma: Maintenance add-on)
  if (user.role === 'maintenance') redirect('/maintenance')

  return <HomeScreen user={user} />
}
