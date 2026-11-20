'use client'

/* eslint-disable @next/next/no-img-element -- badge art comes from Supabase storage */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Award, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { ProgressBar } from '@/components/v2/ui/primitives'
import type { Achievement, BadgeRequest, UserAchievement } from '@/types/database'

export interface BadgeView {
  achievement: Achievement
  earned: UserAchievement | null
  request: BadgeRequest | null
}

/** Ring colour by rarity (Figma: Badges 65:708 rings in the venue palette). */
const RARITY: Record<string, { ring: string; text: string; label: string }> = {
  Common: { ring: 'border-gl-learn/60 bg-gl-learn/10', text: 'text-gl-learn', label: 'Common' },
  Rare: { ring: 'border-gl-green/60 bg-gl-green/10', text: 'text-gl-green', label: 'Rare' },
  Epic: { ring: 'border-gl-calendar/60 bg-gl-calendar/10', text: 'text-gl-calendar', label: 'Epic' },
  Legendary: { ring: 'border-gl-amber/60 bg-gl-amber/10', text: 'text-gl-amber', label: 'Legendary' },
}

function BadgeArt({ badge, size = 'md' }: { badge: BadgeView; size?: 'md' | 'lg' }) {
  const r = RARITY[badge.achievement.rarity ?? 'Common'] ?? RARITY.Common
  const big = size === 'lg'
  if (!badge.earned?.completed) {
    return (
      <span className={cn('flex items-center justify-center rounded-full border border-gl-hairline bg-gl-raised text-gl-subtle', big ? 'size-28' : 'size-14')}>
        <Lock className={big ? 'size-10' : 'size-5'} />
      </span>
    )
  }
  return (
    <span className={cn('flex items-center justify-center overflow-hidden rounded-full border-2', r.ring, big ? 'size-28' : 'size-14')}>
      {badge.achievement.imageUrl ? (
        <img src={badge.achievement.imageUrl} alt="" className="size-full object-cover" />
      ) : (
        <Award className={cn(r.text, big ? 'size-12' : 'size-6')} />
      )}
    </span>
  )
}

function BadgeDetail({ badge, onDone }: { badge: BadgeView; onDone: () => void }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const a = badge.achievement
  const earned = badge.earned?.completed
  const r = RARITY[a.rarity ?? 'Common'] ?? RARITY.Common
  const progress = badge.earned?.currentProgress ?? 0

  async function request() {
    setBusy(true)
    setError(null)
    const res = await fetch('/api/achievements/badge-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ achievementId: a.id }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t send. Try again.')
    router.refresh()
    onDone()
  }

  return (
    <div className="flex flex-col items-center gap-3 px-1 pb-2 text-center">
      <BadgeArt badge={badge} size="lg" />
      <h2 id="badge-title" className="text-2xl font-bold tracking-[-0.02em] text-gl-fg">
        {a.name}
      </h2>
      <span className={cn('font-display text-xs font-bold uppercase tracking-[0.1em]', r.text)}>{r.label}</span>
      {a.description && <p className="text-[15px] text-gl-muted">{a.description}</p>}
      {earned && badge.earned?.awardedAt && (
        <p className="text-sm text-gl-green">
          Earned {new Date(badge.earned.awardedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      )}
      {!earned && a.requiresProgress && a.requiredCount > 1 && (
        <div className="flex w-full flex-col gap-1.5 pt-1">
          <ProgressBar percent={(progress / a.requiredCount) * 100} className="bg-gl-learn" />
          <span className="text-xs text-gl-muted">
            {progress} of {a.requiredCount}
          </span>
        </div>
      )}
      {!earned &&
        (badge.request?.status === 'pending' ? (
          <p className="pt-2 text-sm font-semibold text-gl-amber">Requested. Waiting for a manager.</p>
        ) : (
          <div className="flex w-full flex-col gap-2 pt-2">
            {badge.request?.status === 'declined' && (
              <p className="text-sm text-gl-muted">
                Last request was declined{badge.request.rejectionReason ? `: ${badge.request.rejectionReason}` : '.'}
              </p>
            )}
            {error && <p className="text-[13px] text-gl-red">{error}</p>}
            <button
              type="button"
              onClick={request}
              disabled={busy}
              className="w-full rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60"
            >
              {busy ? 'Sending…' : 'Request from a manager'}
            </button>
          </div>
        ))}
    </div>
  )
}

/** Figma: Learn · Badges (65:708). */
export function BadgeGrid({ badges, narrow = false }: { badges: BadgeView[]; /** Always three across (desktop column) */ narrow?: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = badges.find(b => b.achievement.id === openId) ?? null

  return (
    <>
      <div className={cn('grid grid-cols-3 gap-2.5', !narrow && 'sm:grid-cols-4')}>
        {badges.map(b => {
          const earned = b.earned?.completed
          return (
            <button
              key={b.achievement.id}
              type="button"
              onClick={() => setOpenId(b.achievement.id)}
              className={cn(
                'flex flex-col items-center gap-2.5 rounded-[18px] border border-gl-hairline bg-gl-surface px-2 py-4 transition-colors hover:border-white/15',
                !earned && 'opacity-50'
              )}
            >
              <BadgeArt badge={b} />
              <span className="line-clamp-2 text-center text-[13px] font-semibold leading-4 text-gl-fg">{b.achievement.name}</span>
              {!earned && b.request?.status === 'pending' && (
                <span className="text-[10px] font-semibold text-gl-amber">Requested</span>
              )}
            </button>
          )
        })}
      </div>
      <Sheet open={open != null} onClose={() => setOpenId(null)} labelledBy="badge-title" header={<span />}>
        {open && <BadgeDetail key={open.achievement.id} badge={open} onDone={() => setOpenId(null)} />}
      </Sheet>
    </>
  )
}
