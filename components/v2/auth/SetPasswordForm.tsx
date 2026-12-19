'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { Field, TextInput } from '@/components/v2/ui/form'

/**
 * Lands from an invite or reset email. Supabase puts a short-lived session in the link
 * (#access_token=… or ?token_hash=…&type=…); we use it once to save the new password, then hand
 * the token to the portal so it can sign the manager in. Nothing is kept in the browser.
 */
export function SetPasswordForm() {
  const router = useRouter()
  const supabase: SupabaseClient = useMemo(
    () =>
      createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      }),
    []
  )
  const [token, setToken] = useState<string | null>(null)
  const [state, setState] = useState<'checking' | 'ready' | 'invalid'>('checking')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function read() {
      const hash = new URLSearchParams(window.location.hash.slice(1))
      const query = new URLSearchParams(window.location.search)
      // Don't leave tokens in the address bar or history
      window.history.replaceState(null, '', window.location.pathname)

      const accessToken = hash.get('access_token')
      const refreshToken = hash.get('refresh_token')
      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        if (!cancelled) {
          setToken(error ? null : accessToken)
          setState(error ? 'invalid' : 'ready')
        }
        return
      }
      const tokenHash = query.get('token_hash')
      const type = query.get('type')
      if (tokenHash && (type === 'invite' || type === 'recovery')) {
        const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
        if (!cancelled) {
          setToken(error ? null : data.session?.access_token ?? null)
          setState(error || !data.session ? 'invalid' : 'ready')
        }
        return
      }
      if (!cancelled) setState('invalid')
    }
    read()
    return () => {
      cancelled = true
    }
  }, [supabase])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 10) return setError('Use at least 10 characters')
    if (password !== confirm) return setError("The passwords don't match")
    setBusy(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      const res = await fetch('/api/auth/management/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: token }),
      })
      const body = await res.json().catch(() => ({}))
      await supabase.auth.signOut().catch(() => {})
      if (!res.ok) {
        setError(body.error ?? 'Password saved, but we could not sign you in. Try the management login.')
        return
      }
      router.push('/manage')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  if (state === 'checking') return <p className="text-[15px] text-gl-muted">Checking your link…</p>
  if (state === 'invalid') {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-2xl font-bold text-gl-fg">That link has expired</h1>
        <p className="text-[15px] text-gl-muted">Links work once and only for a short time. Ask an admin for a new invite, or reset your password.</p>
        <Link href="/login/management" className="text-sm font-semibold text-gl-fg underline-offset-4 hover:underline">Go to management login</Link>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gl-fg">Set your password</h1>
        <p className="pt-1 text-[15px] text-gl-muted">For your management login. At least 10 characters.</p>
      </div>
      <Field label="New password">
        <TextInput type="password" autoComplete="new-password" required minLength={10} value={password} onChange={e => setPassword(e.target.value)} />
      </Field>
      <Field label="Type it again">
        <TextInput type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} />
      </Field>
      <p className="min-h-5 text-center text-[13px] text-gl-red" role="status">{error ?? ''}</p>
      <button
        type="submit"
        disabled={busy}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {busy ? 'Saving…' : 'Save and log in'}
      </button>
    </form>
  )
}
