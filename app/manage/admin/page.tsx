import Link from 'next/link'
import { Plus } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getAccounts } from '@/lib/v2/accounts'
import { AdminFrame } from '@/components/v2/admin/AdminFrame'
import { AccountsList } from '@/components/v2/admin/AccountsList'

export const metadata = { title: 'Admin · Accounts' }

/** Figma: Admin · Accounts (152:711). Who has a management login, and invites for new ones. */
export default async function AdminAccountsPage() {
  await requireAdmin()
  const accounts = await getAccounts()

  return (
    <AdminFrame
      subtitle={`Admins only  ·  ${accounts.length} accounts`}
      action={
        <Link
          href="/manage/staff/new"
          className="flex items-center gap-1.5 rounded-xl bg-gl-raised px-3.5 py-2 text-sm font-semibold text-gl-fg hover:bg-white/15"
        >
          <Plus className="size-4" />
          Add
        </Link>
      }
    >
      <AccountsList accounts={accounts} />
    </AdminFrame>
  )
}
