'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'

export function LogOutButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function logOut() {
    setBusy(true)
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null)
    router.push('/login')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={logOut}
      disabled={busy}
      className="flex w-full items-center justify-center gap-2 rounded-[14px] border border-gl-hairline bg-gl-surface px-4 py-[13px] text-[15px] font-semibold text-gl-red transition-colors hover:bg-gl-raised disabled:opacity-60"
    >
      <LogOut className="size-[18px]" />
      {busy ? 'Logging out…' : 'Log out'}
    </button>
  )
}
