'use client'

import { useEffect, useState } from 'react'
import { Bell, BellOff, Share } from 'lucide-react'
import { Sheet } from '@/components/v2/ui/Sheet'
import { IconTile } from '@/components/v2/ui/primitives'
import {
  checkSubscribed,
  isPushSupported,
  needsHomeScreenInstall,
  subscribeToPush,
} from '@/lib/push-subscribe'

type Mode = 'hidden' | 'prompt' | 'enabling' | 'denied' | 'install' | 'done'

// sessionStorage clears when the app is closed, so the reminder comes back on the next open
const DISMISSED_KEY = 'gl_stay_in_loop_dismissed'

function wasDismissed() {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

function rememberDismissed() {
  try {
    sessionStorage.setItem(DISMISSED_KEY, '1')
  } catch {
    // Private mode or blocked storage: the reminder just shows again next time
  }
}

/**
 * Reminder to turn notifications on. Shown once each time the app is opened while
 * notifications are off, and always dismissible (replaces the V1 full-screen gate).
 */
export function StayInTheLoop() {
  const [mode, setMode] = useState<Mode>('hidden')

  useEffect(() => {
    if (wasDismissed()) return
    let cancelled = false

    const check = async (): Promise<Mode> => {
      if (needsHomeScreenInstall()) return 'install'
      if (!isPushSupported()) return 'hidden'
      if (Notification.permission === 'denied') return 'denied'
      if (Notification.permission === 'granted') {
        if (await checkSubscribed()) return 'hidden'
        // Permission is there but the subscription went missing: quietly fix it
        return (await subscribeToPush()) ? 'hidden' : 'prompt'
      }
      return 'prompt'
    }

    const timer = setTimeout(async () => {
      const next = await check()
      if (!cancelled) setMode(next)
    }, 600)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  const dismiss = () => {
    rememberDismissed()
    setMode('hidden')
  }

  const enable = async () => {
    setMode('enabling')
    const permission = await Notification.requestPermission()
    if (permission === 'denied') return setMode('denied')
    if (permission === 'granted' && (await subscribeToPush())) {
      setMode('done')
      setTimeout(() => setMode('hidden'), 1800)
      return
    }
    setMode('prompt')
  }

  return (
    <Sheet
      open={mode !== 'hidden'}
      onClose={dismiss}
      labelledBy="stay-in-loop-title"
      className="gap-4 px-5"
      header={
        <IconTile size="lg" className="bg-gl-amber/[0.16] text-gl-amber">
          {mode === 'denied' ? <BellOff /> : <Bell />}
        </IconTile>
      }
    >
      <div className="flex flex-col gap-2">
        <h2
          id="stay-in-loop-title"
          className="title-shadow font-display text-[34px] font-black uppercase leading-[34px] text-gl-fg [--title-shadow:rgb(var(--rgb-gaitens-yellow))]"
        >
          {mode === 'done' ? "You're in the loop" : 'Stay in the loop'}
        </h2>
        <p className="text-[15px] leading-[22px] text-gl-muted">
          {mode === 'done' && 'Notifications are on. We will only ping you for things that matter.'}
          {(mode === 'prompt' || mode === 'enabling') &&
            'Turn on notifications for training reminders, badge awards and important updates from your team.'}
          {mode === 'denied' &&
            'Notifications are blocked for this app. Open your phone Settings, find Gaitens Portal, tap Notifications and switch them on.'}
          {mode === 'install' && (
            <>
              On iPhone, notifications need the app on your home screen. In Safari tap{' '}
              <Share className="inline size-4 align-[-2px] text-gl-fg" aria-label="Share" />, then Add to Home
              Screen, and open it from there.
            </>
          )}
        </p>
      </div>

      {mode !== 'done' && (
        <div className="flex flex-col gap-2">
          {(mode === 'prompt' || mode === 'enabling') && (
            <button
              type="button"
              onClick={enable}
              disabled={mode === 'enabling'}
              className="rounded-[14px] bg-gl-yellow px-4 py-[13px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
            >
              {mode === 'enabling' ? 'Turning on…' : 'Turn on notifications'}
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            className="rounded-[14px] bg-gl-raised px-4 py-[13px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15"
          >
            {mode === 'prompt' || mode === 'enabling' ? 'Not now' : 'Got it'}
          </button>
        </div>
      )}
    </Sheet>
  )
}
