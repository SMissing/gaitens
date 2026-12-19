'use client'

import Link from 'next/link'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { getPostLoginPath } from '@/lib/safe-return-url'
import { loginSchema } from '@/lib/validation'
import { cn } from '@/lib/utils'
import { Delete } from 'lucide-react'

interface LoginFormProps {
  fromQuery?: string | null
}

/**
 * Figma: Sign in (65:554). Same flow as the V1 LoginForm: 4-digit code, lock check,
 * "Is this you?", then sign in. Only the look has changed.
 */
export function LoginForm({ fromQuery }: LoginFormProps) {
  const router = useRouter()
  const [staffCode, setStaffCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showNameConfirmation, setShowNameConfirmation] = useState(false)
  const [showWelcomeFlash, setShowWelcomeFlash] = useState(false)
  const [userName, setUserName] = useState('')
  const [userId, setUserId] = useState('')


  const handleConfirmLogin = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, staffCode }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        setError(errorData.error || 'Login failed')
        setIsLoading(false)
        return
      }

      // Clear failed attempts on success
      await fetch('/api/auth/clear-attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffCode }),
      })

      const destination = getPostLoginPath(fromQuery)
      setShowWelcomeFlash(true)
      setTimeout(() => {
        router.push(destination)
        router.refresh()
      }, 1600)
    } catch (err) {
      setError('An error occurred. Please try again.')
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setShowNameConfirmation(false)
    setStaffCode('')
    setUserName('')
    setUserId('')
    setError(null)
  }

  const handleNumberClick = (num: string) => {
    if (staffCode.length < 4 && !isLoading) {
      setStaffCode(prev => prev + num)
      setError(null)
    }
  }

  const handleBackspace = () => {
    setStaffCode(prev => prev.slice(0, -1))
    setError(null)
  }

  const handleSubmit = useCallback(async () => {
    if (staffCode.length !== 4) return
    
    setError(null)

    // Validate staff code format
    const validation = loginSchema.safeParse({ staffCode })
    if (!validation.success) {
      setError('Please enter a valid 4-digit code')
      return
    }

    setIsLoading(true)

    try {
      // Check if code is locked
      const lockResponse = await fetch('/api/auth/check-lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffCode }),
      })

      if (!lockResponse.ok) {
        const lockData = await lockResponse.json()
        if (lockData.locked) {
          const minutesLeft = Math.ceil(lockData.lockedUntil / 60000)
          setError(`Too many failed attempts. Please try again in ${minutesLeft} minute(s).`)
          setIsLoading(false)
          return
        }
      }

      // Get user by staff code
      const userResponse = await fetch('/api/auth/get-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffCode }),
      })

      if (!userResponse.ok) {
        const errorData = await userResponse.json()
        setError(errorData.error || 'Invalid staff code')
        // Clear the entered code so we don't immediately re-submit the same invalid code
        // via the auto-submit effect, and so the user can re-enter a new code.
        setStaffCode('')
        setIsLoading(false)
        return
      }

      const userData = await userResponse.json()
      
      // Show name confirmation
      setUserName(userData.name)
      setUserId(userData.id)
      setShowNameConfirmation(true)
      setIsLoading(false)
    } catch (err) {
      setError('An error occurred. Please try again.')
      setIsLoading(false)
    }
  }, [staffCode])

  // Auto-submit when 4 digits are entered
  useEffect(() => {
    if (staffCode.length === 4 && !isLoading && !showNameConfirmation) {
      const timer = setTimeout(() => {
        handleSubmit()
      }, 300) // Small delay for better UX
      return () => clearTimeout(timer)
    }
  }, [staffCode, isLoading, showNameConfirmation, handleSubmit])

  const key =
    'flex h-16 items-center justify-center rounded-2xl border border-gl-hairline bg-gl-surface text-[28px] font-semibold text-gl-fg transition-colors hover:bg-gl-raised active:bg-white/15 disabled:opacity-40'

  if (showWelcomeFlash) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <p className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">Welcome back</p>
        <h2 className="title-shadow font-display text-[44px] font-black uppercase leading-[44px] text-gl-fg [--title-shadow:rgb(var(--rgb-spirits-magenta))]">
          {userName.split(' ')[0]}
        </h2>
        <p className="text-[15px] text-gl-muted">Let&apos;s see what&apos;s on today…</p>
      </div>
    )
  }

  if (showNameConfirmation) {
    return (
      <div className="flex flex-col items-center gap-5 text-center">
        <div>
          <p className="text-[15px] text-gl-muted">Is this you?</p>
          <p className="pt-1 text-[28px] font-bold tracking-[-0.02em] text-gl-fg">{userName}</p>
        </div>
        {error && <p className="text-[13px] text-gl-red">{error}</p>}
        <div className="flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={handleConfirmLogin}
            disabled={isLoading}
            className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
          >
            {isLoading ? 'Signing in…' : "Yes, that's me"}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={isLoading}
            className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15"
          >
            No, go back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col items-center gap-7">
      <div className="flex flex-col items-center gap-5">
        <h1 className="text-2xl font-bold text-gl-fg">Enter your PIN</h1>
        <div className="flex gap-5" aria-label={`${staffCode.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map(i => (
            <span
              key={i}
              className={cn(
                'size-3.5 rounded-full border-2 transition-colors',
                staffCode[i] ? 'border-gl-fg bg-gl-fg' : 'border-gl-subtle bg-transparent'
              )}
            />
          ))}
        </div>
        <p className={cn('min-h-5 text-center text-[13px]', error ? 'text-gl-red' : 'text-gl-muted')} role="status">
          {error ?? (isLoading ? 'Checking…' : '')}
        </p>
      </div>

      <div className="grid w-full max-w-[320px] grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
          <button key={n} type="button" onClick={() => handleNumberClick(String(n))} disabled={isLoading || staffCode.length >= 4} className={key}>
            {n}
          </button>
        ))}
        <span />
        <button type="button" onClick={() => handleNumberClick('0')} disabled={isLoading || staffCode.length >= 4} className={key}>
          0
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          disabled={isLoading || staffCode.length === 0}
          aria-label="Delete last digit"
          className="flex h-16 items-center justify-center rounded-2xl text-gl-muted transition-colors hover:text-gl-fg disabled:opacity-40"
        >
          <Delete className="size-7" />
        </button>
      </div>

      <div className="flex flex-col items-center gap-2">
        <p className="text-center text-[13px] text-gl-subtle">Forgot your PIN? Ask a manager to reset it.</p>
        <Link
          href={fromQuery ? `/login/management?from=${encodeURIComponent(fromQuery)}` : '/login/management'}
          className="text-[13px] font-semibold text-gl-muted underline-offset-4 hover:text-gl-fg hover:underline"
        >
          Management login
        </Link>
      </div>
    </div>
  )
}
