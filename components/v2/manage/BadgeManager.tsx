'use client'

/* eslint-disable @next/next/no-img-element -- badge art from Supabase storage */
import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Award, Plus, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Avatar, Surface } from '@/components/v2/ui/primitives'
import { Field, TextInput, ToggleRow } from '@/components/v2/ui/form'
import type { Achievement, AchievementRarity } from '@/types/database'

const RARITIES: AchievementRarity[] = ['Common', 'Rare', 'Epic', 'Legendary']

function BadgeImage({ url, className }: { url: string | null; className?: string }) {
  return (
    <span className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-gl-learn/50 bg-gl-learn/10 text-gl-learn', className)}>
      {url ? <img src={url} alt="" className="size-full object-cover" /> : <Award className="size-1/2" />}
    </span>
  )
}

/** Figma: Manage · New badge (74:1031). Creates through /api/achievements. */
function NewBadgeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [rarity, setRarity] = useState<AchievementRarity>('Common')
  const [counted, setCounted] = useState(false)
  const [count, setCount] = useState('10')
  const [image, setImage] = useState<string | null>(null)
  const [busy, setBusy] = useState<'upload' | 'save' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function upload(file: File | undefined) {
    if (!file) return
    setBusy('upload')
    const form = new FormData()
    form.append('file', file)
    const res = await fetch('/api/achievements/upload', { method: 'POST', body: form }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok || !data?.url) return setError('The image didn’t upload.')
    setImage(data.url)
  }

  async function save() {
    if (!name.trim()) return setError('Give the badge a name.')
    const n = Number(count)
    if (counted && (!Number.isInteger(n) || n < 2)) return setError('Steps must be a whole number, 2 or more.')
    setBusy('save')
    setError(null)
    const res = await fetch('/api/achievements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        description: description.trim() || null,
        requiresProgress: counted,
        requiredCount: counted ? n : 1,
        imageUrl: image,
        rarity,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save.')
    setName('')
    setDescription('')
    setImage(null)
    router.refresh()
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="New badge" className="gap-3.5">
      <div className="mx-1 flex flex-col items-center gap-2 rounded-[20px] border border-gl-hairline bg-gradient-to-br from-[#2a0f3d] to-gl-surface p-5">
        <button type="button" onClick={() => fileRef.current?.click()} aria-label="Badge image">
          <BadgeImage url={image} className="size-20" />
        </button>
        <span className="text-lg font-bold text-gl-fg">{name || 'Badge name'}</span>
        <span className="text-xs text-gl-muted">{busy === 'upload' ? 'Uploading…' : 'Tap the circle to add an image'}</span>
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={e => upload(e.target.files?.[0])} />
      </div>
      <Field label="Name" className="px-1">
        <TextInput value={name} onChange={e => setName(e.target.value)} maxLength={80} />
      </Field>
      <Field label="How do staff earn it?" className="px-1">
        <TextInput value={description} onChange={e => setDescription(e.target.value)} maxLength={200} />
      </Field>
      <div className="flex flex-col gap-2 px-1">
        <span className="text-sm font-semibold text-gl-fg">Rarity</span>
        <div className="flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]">
          {RARITIES.map(r => (
            <button key={r} type="button" onClick={() => setRarity(r)} className={cn('flex-1 rounded-[9px] py-2 text-[13px] font-semibold', rarity === r ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted')}>
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="px-1">
        <ToggleRow title="Earned in steps" hint="E.g. 10 shout-outs. A manager adds progress." checked={counted} onChange={setCounted} />
      </div>
      {counted && (
        <Field label="Steps to earn it" className="px-1">
          <TextInput type="number" min={2} value={count} onChange={e => setCount(e.target.value)} />
        </Field>
      )}
      {error && <p className="px-1 text-[13px] text-gl-red">{error}</p>}
      <button type="button" onClick={save} disabled={busy != null} className="mx-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
        {busy === 'save' ? 'Saving…' : 'Create badge'}
      </button>
    </Sheet>
  )
}

function AwardSheet({ badge, people, onClose }: { badge: Achievement | null; people: { id: string; name: string; site: string | null }[]; onClose: () => void }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const matches = useMemo(() => {
    const query = q.trim().toLowerCase()
    return (query ? people.filter(p => p.name.toLowerCase().includes(query)) : people).slice(0, 8)
  }, [people, q])

  async function award(userId: string, name: string) {
    if (!badge) return
    setBusy(userId)
    setMessage(null)
    const res = await fetch('/api/achievements/award', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, achievementId: badge.id }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    setMessage(res?.ok ? `Awarded to ${name.split(' ')[0]}.` : data?.error ?? 'That didn’t work.')
    if (res?.ok) router.refresh()
  }

  return (
    <Sheet open={badge != null} onClose={onClose} title={badge ? `Award ${badge.name}` : ''} className="gap-2">
      <label className="mx-1 flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
        <Search className="size-[18px] text-gl-subtle" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search staff" className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none" />
      </label>
      {message && <p className="px-1 text-[13px] text-gl-green">{message}</p>}
      {matches.map(p => (
        <div key={p.id} className="mx-1 flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={p.name} className="size-8 text-[10px]" />
          <span className="min-w-0 flex-1 truncate text-[15px] text-gl-fg">{p.name}</span>
          <button type="button" disabled={busy != null} onClick={() => award(p.id, p.name)} className="rounded-full bg-gl-raised px-3 py-1.5 text-[13px] font-semibold text-gl-fg disabled:opacity-60">
            {busy === p.id ? '…' : 'Award'}
          </button>
        </div>
      ))}
    </Sheet>
  )
}

export function BadgeManager({ badges, people, earned }: { badges: Achievement[]; people: { id: string; name: string; site: string | null }[]; earned: Record<string, number> }) {
  const [creating, setCreating] = useState(false)
  const [awarding, setAwarding] = useState<Achievement | null>(null)

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => setCreating(true)} className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[13px] text-[15px] font-semibold text-gl-ink">
        <Plus className="size-4" /> New badge
      </button>
      <Surface>
        <ul className="divide-y divide-gl-hairline">
          {badges.map(b => (
            <li key={b.id} className="flex items-center gap-3 px-3.5 py-3">
              <BadgeImage url={b.imageUrl} className="size-11" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[15px] font-semibold text-gl-fg">{b.name}</span>
                <span className="truncate text-xs text-gl-muted">
                  {[b.rarity ?? 'Common', `${earned[b.id] ?? 0} earned`, b.requiresProgress ? `${b.requiredCount} steps` : null].filter(Boolean).join('  ·  ')}
                </span>
              </span>
              <button type="button" onClick={() => setAwarding(b)} className="shrink-0 rounded-full bg-gl-raised px-3 py-1.5 text-[13px] font-semibold text-gl-fg">
                Award
              </button>
            </li>
          ))}
        </ul>
      </Surface>
      <NewBadgeSheet open={creating} onClose={() => setCreating(false)} />
      <AwardSheet badge={awarding} people={people} onClose={() => setAwarding(null)} />
    </div>
  )
}
