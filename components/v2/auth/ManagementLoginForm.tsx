'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { getPostLoginPath } from '@/lib/safe-return-url'
import { Field, TextInput } from '@/components/v2/ui/form'

/** Management login: email + password, for managers and admins. Staff keep the 4 digit code. */
export function ManagementLoginForm({ fromQuery }: { fromQuery?: string }) {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'forgot' | 'sent'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(mode === 'forgot' ? '/api/auth/management/reset' : '/api/auth/management/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'forgot' ? { email } : { email, password }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(body.error ?? 'Something went wrong. Try again.')
        return
      }
      if (mode === 'forgot') {
        setMode('sent')
        return
      }
      router.push(getPostLoginPath(fromQuery ?? '/manage'))
      router.refresh()
    } catch {
      setError('Could not reach the portal. Check your connection.')
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'sent') {
    return (
      <div className="flex w-full flex-col items-center gap-4 text-center">
        <h1 className="text-2xl font-bold text-gl-fg">Check your email</h1>
        <p className="text-[15px] text-gl-muted">If {email} has a management login, a link to set a new password is on its way.</p>
        <button type="button" onClick={() => setMode('login')} className="text-sm font-semibold text-gl-fg underline-offset-4 hover:underline">
          Back to log in
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gl-fg">{mode === 'forgot' ? 'Reset your password' : 'Management login'}</h1>
        <p className="pt-1 text-[15px] text-gl-muted">
          {mode === 'forgot' ? "We'll email you a link." : 'Managers and admins. Staff use their 4 digit code.'}
        </p>
      </div>
      <Field label="Email">
        <TextInput type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
      </Field>
      {mode === 'login' && (
        <Field label="Password">
          <TextInput type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
        </Field>
      )}
      <p className="min-h-5 text-center text-[13px] text-gl-red" role="status">{error ?? ''}</p>
      <button
        type="submit"
        disabled={busy}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {busy ? 'Checking…' : mode === 'forgot' ? 'Send link' : 'Log in'}
      </button>
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={() => { setMode(mode === 'forgot' ? 'login' : 'forgot'); setError(null) }}
          className="font-semibold text-gl-muted hover:text-gl-fg"
        >
          {mode === 'forgot' ? 'Back to log in' : 'Forgot password?'}
        </button>
        <Link href="/login" className="font-semibold text-gl-muted hover:text-gl-fg">Use a 4 digit code</Link>
      </div>
    </form>
  )
}
