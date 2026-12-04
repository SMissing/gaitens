'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers from Figma */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Search, Wrench } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROLE_LABEL } from '@/lib/v2/format'
import { venueFromText } from '@/lib/v2/venues'
import { Avatar, SectionLabel, Surface } from '@/components/v2/ui/primitives'
import { VENUES } from '@/components/v2/calendar/EventArt'

export interface StaffRow {
  id: string
  name: string
  role: string
  site: string | null
  active: boolean
  isMaintenance?: boolean
}

/** Figma: Manage · Staff (73:865). Search, venue chips, everyone A–Z. */
export function StaffDirectory({
  staff,
  hrefBase = '/manage/staff',
  notes,
}: {
  staff: StaffRow[]
  /** Each row links to `${hrefBase}/${id}` */
  hrefBase?: string
  /** Extra text after role and venue, keyed by staff id */
  notes?: Record<string, string>
}) {
  const [q, setQ] = useState('')
  const [venue, setVenue] = useState<string | null>(null)
  const [showInactive, setShowInactive] = useState(false)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return staff.filter(s => {
      if (!showInactive && !s.active) return false
      if (venue && venueFromText(s.site) !== venue) return false
      if (!query) return true
      return s.name.toLowerCase().includes(query) || (ROLE_LABEL[s.role] ?? s.role).toLowerCase().includes(query)
    })
  }, [staff, q, venue, showInactive])

  const inactiveCount = staff.filter(s => !s.active).length

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-center gap-2.5 rounded-[14px] border border-gl-hairline bg-gl-surface px-3.5 py-3">
        <Search className="size-[18px] shrink-0 text-gl-subtle" />
        <input
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search by name or role"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-gl-fg placeholder:text-gl-subtle focus:outline-none"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={venue === null}
          onClick={() => setVenue(null)}
          className={cn(
            'rounded-full border px-3.5 py-2 text-sm font-semibold',
            venue === null ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
          )}
        >
          All
        </button>
        {VENUES.map(v => (
          <button
            key={v.key}
            type="button"
            aria-pressed={venue === v.key}
            onClick={() => setVenue(venue === v.key ? null : v.key)}
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold',
              venue === v.key ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
            )}
          >
            <img src={v.sticker} alt="" width={16} height={16} className="size-4 max-w-none" />
            {v.name}
          </button>
        ))}
      </div>

      <section>
        <SectionLabel
          className="text-gl-learn"
          aside={
            inactiveCount > 0 ? (
              <button type="button" onClick={() => setShowInactive(s => !s)} className="text-sm font-medium text-gl-muted hover:text-gl-fg">
                {showInactive ? 'Hide inactive' : `Show inactive (${inactiveCount})`}
              </button>
            ) : undefined
          }
        >
          {`Everyone  ·  ${filtered.length}`}
        </SectionLabel>
        {filtered.length === 0 ? (
          <Surface className="px-4 py-5 text-[15px] text-gl-muted">No one matches.</Surface>
        ) : (
          <Surface>
            <ul className="divide-y divide-gl-hairline">
              {filtered.map(s => {
                const v = VENUES.find(x => x.key === venueFromText(s.site))
                return (
                  <li key={s.id}>
                    <Link href={`${hrefBase}/${s.id}`} className={cn('flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]', !s.active && 'opacity-50')}>
                      <Avatar name={s.name} className="size-10 text-sm" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-base font-semibold text-gl-fg">{s.name}</span>
                        <span className="flex items-center gap-1.5 truncate text-[13px] text-gl-muted">
                          {v && <img src={v.sticker} alt="" width={14} height={14} className="size-3.5 max-w-none" />}
                          {[ROLE_LABEL[s.role] ?? s.role, s.site, notes?.[s.id], s.active ? null : 'Inactive'].filter(Boolean).join('  ·  ')}
                          {s.isMaintenance && <Wrench className="size-3.5 shrink-0 text-gl-green" aria-label="Maintenance team" />}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </Surface>
        )}
      </section>
    </div>
  )
}
