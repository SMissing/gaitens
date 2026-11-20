/* eslint-disable @next/next/no-img-element -- wordmark exported as a PNG */
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getPostLoginPath } from '@/lib/safe-return-url'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { LoginForm } from '@/components/v2/auth/LoginForm'

/** Figma: Sign in · Login (65:554). */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: { from?: string | string[] }
}) {
  const fromRaw = Array.isArray(searchParams.from) ? searchParams.from[0] : searchParams.from

  const user = await getCurrentUser()
  if (user) {
    redirect(getPostLoginPath(fromRaw))
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center overflow-hidden px-5" data-no-scroll>
      <HeaderAtmosphere />
      <div className="relative flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-10 py-10">
        <img src="/logos/gtnslogo_text.png" alt="Gaitens Leisure Group" width={220} height={82} className="h-auto w-[220px]" />
        <LoginForm fromQuery={fromRaw} />
      </div>
    </div>
  )
}
