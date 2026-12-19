/* eslint-disable @next/next/no-img-element -- wordmark exported as a PNG */
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getPostLoginPath } from '@/lib/safe-return-url'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { ManagementLoginForm } from '@/components/v2/auth/ManagementLoginForm'

export const metadata = { title: 'Management login' }

/** Management login (email + password). Figma: Compliance read me board, manager side. */
export default async function ManagementLoginPage({ searchParams }: { searchParams: { from?: string | string[] } }) {
  const fromRaw = Array.isArray(searchParams.from) ? searchParams.from[0] : searchParams.from
  if (await getCurrentUser()) redirect(getPostLoginPath(fromRaw))

  return (
    <div className="relative flex min-h-dvh flex-col items-center overflow-hidden px-5" data-no-scroll>
      <HeaderAtmosphere />
      <div className="relative flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-10 py-10">
        <img src="/logos/gtnslogo_text.png" alt="Gaitens Leisure Group" width={220} height={82} className="h-auto w-[220px]" />
        <ManagementLoginForm fromQuery={fromRaw} />
      </div>
    </div>
  )
}
