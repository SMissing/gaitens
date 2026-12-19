/* eslint-disable @next/next/no-img-element -- wordmark exported as a PNG */
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SetPasswordForm } from '@/components/v2/auth/SetPasswordForm'

export const metadata = { title: 'Set your password' }

/** Where invite and reset emails land. Works signed in or out. */
export default function SetPasswordPage() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center overflow-hidden px-5" data-no-scroll>
      <HeaderAtmosphere />
      <div className="relative flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-10 py-10">
        <img src="/logos/gtnslogo_text.png" alt="Gaitens Leisure Group" width={220} height={82} className="h-auto w-[220px]" />
        <SetPasswordForm />
      </div>
    </div>
  )
}
