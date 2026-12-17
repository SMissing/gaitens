'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Avatar } from '@/components/v2/ui/primitives'
import { TextArea } from '@/components/v2/ui/form'
import { STATUS, addDays, dayCount, daysBetween, fromKey, rangeLabel, toKey, todayKey, type DayStatus } from '@/lib/v2/time-off'
import { useIsDesktop } from '@/lib/v2/use-is-desktop'
import { staffListFromApiResponse } from '@/lib/staff-permissions'

type Mode = 'book' | 'manage' | 'add'

interface DayInfo {
  status: DayStatus
  notes: string | null
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** Small status swatch, matching the coloured day boxes (used in the key and pickers). */
function Light({ status, className }: { status: DayStatus; className?: string }) {
  return <span aria-hidden className={cn('block size-2 shrink-0 rounded-[3px]', STATUS[status].bg, className)} />
}

/** Day box fill per status: the whole box is green, yellow or red. */
const DAY_FILL: Record<DayStatus, string> = {
  green: 'border-gl-green/60 bg-gl-green/25',
  yellow: 'border-gl-amber/60 bg-gl-amber/30',
  red: 'border-gl-red/60 bg-gl-red/30',
}

/** Next Fri–Sun, or this one if we are in it. */
function upcomingWeekend(today: string) {
  const d = fromKey(today)
  const dow = (d.getDay() + 6) % 7 // Mon 0 … Sun 6
  const friday = dow >= 4 ? addDays(today, -(dow - 4)) : addDays(today, 4 - dow)
  return [friday, addDays(friday, 1), addDays(friday, 2)]
}

/** Figma: "Busy hero" (118:2229). Sums up how the coming weekend looks. */
function WeekendHero({ days }: { days: { key: string; status: DayStatus }[] }) {
  const busy = days.filter(d => d.status !== 'green')
  const fmt = (k: string) =>
    fromKey(k).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
    })
  const line = busy.length
    ? busy.map(d => `${fmt(d.key)} is ${d.status === 'red' ? 'full' : 'limited'}`).join(', ')
    : 'Every day is open for requests'

  return (
    <div
      className={cn(
        'relative h-[92px] overflow-hidden rounded-[20px] px-[18px] py-4',
        busy.length ? 'bg-gradient-to-r from-gl-amber to-gl-red' : 'bg-gradient-to-r from-gl-green to-[#1ED1EA]'
      )}
    >
      <span
        aria-hidden
        className="absolute -right-12 top-1/2 size-[260px] -translate-y-1/2 rounded-full opacity-30"
        style={{
          backgroundImage: 'repeating-radial-gradient(circle, transparent 0 9px, rgb(255 255 255 / 0.9) 9px 11px)',
        }}
      />
      <p className="relative font-display text-xs font-bold uppercase tracking-[0.1em] text-gl-ink">This weekend</p>
      <p className="relative font-display text-[30px] font-black uppercase leading-8 text-gl-ink">
        {busy.length ? 'Getting busy' : 'Wide open'}
      </p>
      <p className="relative truncate text-[13px] font-medium text-[#2a0a00]">{line}</p>
    </div>
  )
}

interface OffPerson {
  id: string
  name: string
  startDate: string
  endDate: string
}

/** Figma: Time off · manager day (118:2431). Who's off, plus the three-way switch for admins. */
function DaySheetBody({ date, info, canEdit, onSaved }: { date: string; info: DayInfo; canEdit: boolean; onSaved: () => void }) {
  const [people, setPeople] = useState<OffPerson[] | null>(null)
  const [status, setStatus] = useState<DayStatus>(info.status)
  const [notes, setNotes] = useState(info.notes ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/holidays/approved?startDate=${date}&endDate=${date}`, {
      cache: 'no-store',
    })
      .then(r => (r.ok ? r.json() : []))
      .then((rows: any[]) => {
        if (cancelled) return
        setPeople(
          rows.map(r => {
            const u = Array.isArray(r.users) ? r.users[0] : r.users
            return {
              id: r.id,
              name: u?.name ?? 'Someone',
              startDate: r.startDate,
              endDate: r.endDate,
            }
          })
        )
      })
      .catch(() => !cancelled && setPeople([]))
    return () => {
      cancelled = true
    }
  }, [date])

  async function save() {
    setSaving(true)
    setError(null)
    const res = await fetch(`/api/holidays/calendar/${date}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, notes: notes.trim() || null }),
    }).catch(() => null)
    setSaving(false)
    if (!res?.ok) return setError('That didn’t save. Try again.')
    onSaved()
  }

  return (
    <div className="flex flex-col gap-4 px-1">
      <span
        className={cn(
          'flex items-center gap-1.5 self-start rounded-full border px-2.5 py-1 text-xs font-semibold',
          info.status === 'green' && 'border-gl-green/40 bg-gl-green/10 text-gl-green',
          info.status === 'yellow' && 'border-gl-amber/40 bg-gl-amber/10 text-gl-amber',
          info.status === 'red' && 'border-gl-red/40 bg-gl-red/10 text-gl-red'
        )}
      >
        <Light status={info.status} />
        {STATUS[info.status].label}
        {people && `  ·  ${people.length} off`}
      </span>

      <section className="flex flex-col gap-2">
        <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">Who&apos;s off</h3>
        {people == null ? (
          <p className="text-sm text-gl-muted">Loading…</p>
        ) : people.length === 0 ? (
          <p className="text-sm text-gl-muted">No one is booked off.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {people.map(p => (
              <li key={p.id} className="flex items-center gap-3">
                <Avatar name={p.name} className="size-9 text-xs" />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[15px] font-semibold text-gl-fg">{p.name}</span>
                  <span className="truncate text-[13px] text-gl-muted">
                    {p.startDate === p.endDate ? `${rangeLabel(date, date)} only` : rangeLabel(p.startDate, p.endDate)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canEdit && (
        <section className="flex flex-col gap-2.5">
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-you">Set this day</h3>
          <div role="radiogroup" aria-label="Day status" className="grid grid-cols-3 gap-2">
            {(Object.keys(STATUS) as DayStatus[]).map(s => {
              const on = status === s
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setStatus(s)}
                  className={cn(
                    'flex flex-col items-center gap-3 rounded-2xl border px-2 py-4 font-display text-xs font-bold uppercase tracking-[0.08em] transition-colors',
                    on
                      ? s === 'green'
                        ? 'border-gl-green/60 bg-gl-green/10 text-gl-fg'
                        : s === 'yellow'
                          ? 'border-gl-amber/60 bg-gl-amber/10 text-gl-fg'
                          : 'border-gl-red/60 bg-gl-red/10 text-gl-fg'
                      : 'border-gl-hairline bg-gl-surface text-gl-muted hover:text-gl-fg'
                  )}
                >
                  <Light status={s} className="size-3.5" />
                  {STATUS[s].label}
                </button>
              )
            })}
          </div>
          <TextArea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            placeholder="Add a note for staff (optional)"
            aria-label="Note"
          />
          {error && <p className="text-[13px] text-gl-red">{error}</p>}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save day'}
          </button>
        </section>
      )}
      {!canEdit && info.notes && <p className="text-sm text-gl-muted">{info.notes}</p>}
    </div>
  )
}

interface StaffOption {
  id: string
  name: string
}

/** Active staff for the admin "Add for staff" picker, loaded once per calendar. */
function useStaffOptions(enabled: boolean) {
  const [staff, setStaff] = useState<StaffOption[] | null>(null)
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    fetch('/api/staff?active=true', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : []))
      .then(data => {
        if (cancelled) return
        const list: StaffOption[] = staffListFromApiResponse(data).map(u => ({ id: u.id, name: u.name }))
        list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
        setStaff(list)
      })
      .catch(() => !cancelled && setStaff([]))
    return () => {
      cancelled = true
    }
  }, [enabled])
  return staff
}

/**
 * Staff send a request for themselves. With `staff` (admins, "Add for staff"), pick who it's for
 * and it's saved as approved straight away, as the old "Add holiday" did.
 */
function RequestSheetBody({
  start,
  end,
  onDone,
  staff,
}: {
  start: string
  end: string
  onDone: () => void
  staff?: StaffOption[] | null
}) {
  const router = useRouter()
  const forStaff = staff !== undefined
  const [userId, setUserId] = useState('')
  const [reason, setReason] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    if (forStaff && !userId) return setError('Pick who the time off is for.')
    setSending(true)
    setError(null)
    const res = await fetch(forStaff ? '/api/holidays/add' : '/api/holidays/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(forStaff ? { userId } : {}),
        startDate: start,
        endDate: end,
        reason: reason.trim() || null,
      }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setSending(false)
    if (!res?.ok) return setError(data?.error ?? (forStaff ? 'That didn’t save. Try again.' : 'Your request didn’t send. Try again.'))
    onDone()
    if (forStaff) return
    router.push('/holidays')
    router.refresh()
  }

  const days = dayCount(start, end)
  return (
    <div className="flex flex-col gap-4 px-1">
      <div>
        <h2 id="request-sheet-title" className="font-display text-[28px] font-black uppercase leading-8 text-gl-fg">
          {rangeLabel(start, end)}
        </h2>
        <p className="text-sm text-gl-muted">
          {days} {days === 1 ? 'day' : 'days'}.{' '}
          {forStaff ? 'Saved as approved, no request needed.' : 'A manager will approve or decline it.'}
        </p>
      </div>
      {forStaff && (
        <select
          value={userId}
          onChange={e => setUserId(e.target.value)}
          disabled={!staff}
          aria-label="Staff member"
          className="w-full rounded-[14px] border border-gl-hairline bg-gl-surface p-3.5 text-[15px] text-gl-fg transition-colors focus:border-white/35 focus:outline-none disabled:opacity-60 [color-scheme:dark]"
        >
          <option value="">{staff ? 'Who is it for?' : 'Loading staff…'}</option>
          {staff?.map(s => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      )}
      <TextArea
        value={reason}
        onChange={e => setReason(e.target.value)}
        rows={3}
        maxLength={500}
        placeholder={forStaff ? 'Note (optional)' : 'Anything they should know? (optional)'}
        aria-label="Reason"
      />
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={send}
        disabled={sending}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {sending ? (forStaff ? 'Saving…' : 'Sending…') : forStaff ? 'Add time off' : 'Send request'}
      </button>
    </div>
  )
}

/**
 * Figma: Time off · calendar (118:2127). Staff tap available or limited days to build a range;
 * red days can't be picked. Managers can switch to "Who's off" to open a day; admins can set it.
 */
export function TimeOffCalendar({ role, initialMode = 'book' }: { role: string; initialMode?: Mode }) {
  const isManager = role === 'manager' || role === 'admin'
  const isAdmin = role === 'admin'
  const modes: Mode[] = isAdmin ? ['book', 'add', 'manage'] : isManager ? ['book', 'manage'] : ['book']
  const today = todayKey()
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [days, setDays] = useState<Record<string, DayInfo>>({})
  const [offCounts, setOffCounts] = useState<Record<string, number>>({})
  const [weekend, setWeekend] = useState<{ key: string; status: DayStatus }[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<Mode>(modes.includes(initialMode) ? initialMode : 'book')
  const [start, setStart] = useState<string | null>(null)
  const [end, setEnd] = useState<string | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [openDay, setOpenDay] = useState<string | null>(null)
  const [added, setAdded] = useState(false)
  const isDesktop = useIsDesktop()
  const staff = useStaffOptions(isAdmin)
  const picking = mode !== 'manage'
  // Admins adding for staff can record past days; staff booking for themselves can't
  const allowPast = mode === 'add'

  const monthStart = toKey(month)
  const monthEnd = toKey(new Date(month.getFullYear(), month.getMonth() + 1, 0))

  const load = useCallback(async () => {
    setLoading(true)
    const [calRes, countRes] = await Promise.all([
      fetch(`/api/holidays/calendar?startDate=${monthStart}&endDate=${monthEnd}`, { cache: 'no-store' }).catch(() => null),
      isManager
        ? fetch(`/api/holidays/off-counts?startDate=${monthStart}&endDate=${monthEnd}`, { cache: 'no-store' }).catch(() => null)
        : null,
    ])
    const rows: { date: string; status: DayStatus; notes: string | null }[] = calRes?.ok ? await calRes.json() : []
    setDays(Object.fromEntries(rows.map(r => [r.date, { status: r.status, notes: r.notes }])))
    if (countRes?.ok) setOffCounts((await countRes.json()).counts ?? {})
    setLoading(false)
  }, [monthStart, monthEnd, isManager])

  useEffect(() => {
    load()
  }, [load])

  // The weekend banner always looks at the real coming weekend, whatever month is shown
  useEffect(() => {
    const keys = upcomingWeekend(today)
    fetch(`/api/holidays/calendar?startDate=${keys[0]}&endDate=${keys[2]}`, {
      cache: 'no-store',
    })
      .then(r => (r.ok ? r.json() : []))
      .then((rows: { date: string; status: DayStatus }[]) => {
        const byDate = Object.fromEntries(rows.map(r => [r.date, r.status]))
        setWeekend(keys.map(key => ({ key, status: byDate[key] ?? 'green' })))
      })
      .catch(() => setWeekend(null))
  }, [today])

  const statusOf = useCallback((key: string): DayStatus => days[key]?.status ?? 'green', [days])

  const cells = useMemo(() => {
    const lead = (month.getDay() + 6) % 7
    return [...Array(lead).fill(null), ...daysBetween(monthStart, monthEnd)] as (string | null)[]
  }, [month, monthStart, monthEnd])

  const selection = start && end ? daysBetween(start, end) : start ? [start] : []
  const selectionHasLimited = selection.some(k => statusOf(k) === 'yellow')

  function tapDay(key: string) {
    if (mode === 'manage') return setOpenDay(key)
    if ((!allowPast && key < today) || statusOf(key) === 'red') return
    setAdded(false)
    if (!start || end || key < start) {
      setStart(key)
      setEnd(null)
      return
    }
    if (key === start) {
      setStart(null)
      return
    }
    // A range can't run across an unavailable day
    if (daysBetween(start, key).some(k => statusOf(k) === 'red')) {
      setStart(key)
      setEnd(null)
      return
    }
    setEnd(key)
  }

  const shiftMonth = (n: number) => {
    setMonth(m => new Date(m.getFullYear(), m.getMonth() + n, 1))
  }

  const canGoBack = mode !== 'book' || month > new Date(new Date().getFullYear(), new Date().getMonth(), 1)

  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-x-8 lg:gap-y-0">
      {/* Right on desktop (Figma: Desktop · Time off 118:2795): the weekend banner and the day or request panel */}
      <div className="flex flex-col gap-3 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1">
        {weekend && <WeekendHero days={weekend} />}
        {isDesktop && (
          <div className="rounded-[22px] border border-gl-hairline bg-gl-surface p-4">
            {mode === 'manage' ? (
              openDay ? (
                <>
                  <h2 className="title-shadow pb-3 font-display text-[30px] font-black uppercase leading-9 text-gl-fg [--title-shadow:rgb(var(--rgb-gl-amber))]">
                    {fromKey(openDay).toLocaleDateString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </h2>
                  <DaySheetBody
                    key={openDay}
                    date={openDay}
                    info={days[openDay] ?? { status: 'green', notes: null }}
                    canEdit={isAdmin}
                    onSaved={() => {
                      setOpenDay(null)
                      load()
                    }}
                  />
                </>
              ) : (
                <p className="text-[15px] text-gl-muted">
                  Pick a day to see who&apos;s off
                  {isAdmin ? ' and set how busy it is' : ''}.
                </p>
              )
            ) : start ? (
              <RequestSheetBody
                key={mode}
                start={start}
                end={end ?? start}
                staff={mode === 'add' ? staff : undefined}
                onDone={() => {
                  setStart(null)
                  setEnd(null)
                  if (mode === 'add') {
                    setAdded(true)
                    load()
                  }
                }}
              />
            ) : (
              <p className="text-[15px] text-gl-muted">
                {added
                  ? 'Time off added. Pick more days to add another.'
                  : mode === 'add'
                    ? 'Tap a start day, then an end day, then pick who it’s for. Red days are full.'
                    : 'Tap a start day, then an end day. Red days are already full.'}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-1">
        {modes.length > 1 && (
          <div role="tablist" className="flex flex-wrap gap-2 pt-1">
            {modes.map(m => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m)
                  setStart(null)
                  setEnd(null)
                  setAdded(false)
                }}
                className={cn(
                  'rounded-full border px-3.5 py-[7px] text-[13px] font-semibold transition-colors',
                  mode === m ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
                )}
              >
                {m === 'book' ? 'Book for me' : m === 'add' ? 'Add for staff' : "Who's off"}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2.5 pt-1">
          <p className="flex flex-1 items-end gap-2">
            <span className="title-shadow font-display text-[32px] font-black uppercase leading-9 text-gl-fg [--title-shadow:rgb(var(--rgb-bassment-orchid))]">
              {month.toLocaleDateString('en-GB', { month: 'long' })}
            </span>
            <span className="pb-1 font-display text-[15px] font-bold text-gl-muted">{month.getFullYear()}</span>
          </p>
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            disabled={!canGoBack}
            aria-label="Previous month"
            className="flex size-8 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg disabled:opacity-30"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="flex size-8 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg"
          >
            <ArrowRight className="size-4" />
          </button>
        </div>

        <div className={cn('rounded-[22px] border border-gl-hairline bg-[#101010] p-2.5 transition-opacity', loading && 'opacity-60')}>
          <div className="grid grid-cols-7 gap-[5px] pb-[5px]">
            {WEEKDAYS.map((d, i) => (
              <span
                key={i}
                className={cn(
                  'text-center font-display text-[11px] font-bold tracking-[0.1em]',
                  i === 4 || i === 5 ? 'text-gl-you' : 'text-gl-subtle'
                )}
              >
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-[5px] lg:gap-2">
            {cells.map((key, i) => {
              if (!key) return <span key={`blank-${i}`} />
              const status = statusOf(key)
              const past = key < today
              const isToday = key === today
              const edge = key === start || key === end
              const inRange = start && end && key > start && key < end
              const blocked = picking && ((past && !allowPast) || status === 'red')
              const off = offCounts[key]
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => tapDay(key)}
                  disabled={blocked}
                  aria-pressed={edge || Boolean(inRange)}
                  aria-label={`${fromKey(key).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, ${STATUS[status].label}${off ? `, ${off} off` : ''}`}
                  className={cn(
                    'relative flex h-[42px] flex-col items-center justify-center overflow-hidden rounded-xl border transition-colors lg:h-[76px] lg:items-start lg:justify-start lg:rounded-2xl lg:px-3 lg:pt-2',
                    edge ? 'border-transparent bg-gl-fg' : inRange ? 'border-gl-fg/40 bg-[#2a2a2a]' : DAY_FILL[status],
                    isToday && !edge && 'ring-2 ring-gl-fg ring-offset-2 ring-offset-gl-ink',
                    past && picking && 'opacity-35',
                    !blocked && 'hover:brightness-125'
                  )}
                >
                  <span
                    className={cn(
                      'relative font-display text-[19px] font-black leading-6 lg:text-[28px] lg:leading-8',
                      edge ? 'text-gl-ink' : 'text-gl-fg'
                    )}
                  >
                    {fromKey(key).getDate()}
                  </span>
                  {!edge && !inRange && status !== 'green' && (
                    <span
                      className={cn(
                        'relative hidden font-display text-[10px] font-bold uppercase tracking-[0.08em] lg:block',
                        status === 'yellow' ? 'text-gl-amber' : 'text-[#FF8A8A]'
                      )}
                    >
                      {STATUS[status].label}
                    </span>
                  )}
                  {mode === 'manage' && off ? (
                    <span className="absolute right-1 top-0.5 text-[9px] font-bold text-gl-you lg:bottom-2 lg:right-3 lg:top-auto lg:text-xs">
                      {off}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-x-3.5 gap-y-1 px-1">
          {(Object.keys(STATUS) as DayStatus[]).map(s => (
            <span key={s} className="flex items-center gap-[7px] font-display text-xs font-bold uppercase tracking-[0.08em] text-gl-muted">
              <Light status={s} className="size-3" />
              {STATUS[s].label}
            </span>
          ))}
        </div>

        {picking && (
          <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 lg:hidden">
            <div className="flex items-center gap-2.5 rounded-[18px] border border-gl-hairline bg-gl-surface py-3 pl-4 pr-3 shadow-[0_-12px_32px_rgb(10_10_10/0.9)]">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-display text-xl font-black uppercase text-gl-fg">
                  {start ? rangeLabel(start, end ?? start) : added ? 'Time off added' : mode === 'add' ? 'Pick their days' : 'Pick your days'}
                </span>
                <span
                  className={cn(
                    'flex items-center gap-1.5 text-xs',
                    !start ? 'text-gl-muted' : selectionHasLimited ? 'text-gl-amber' : 'text-gl-green'
                  )}
                >
                  {start && <Light status={selectionHasLimited ? 'yellow' : 'green'} />}
                  {!start
                    ? 'Tap a start day, then an end day'
                    : `${selection.length} ${selection.length === 1 ? 'day' : 'days'}, ${selectionHasLimited ? 'some limited' : 'all available'}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                disabled={!start}
                className="shrink-0 rounded-xl bg-gl-yellow px-4 py-[11px] text-sm font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-40"
              >
                {mode === 'add' ? 'Next' : 'Request'}
              </button>
            </div>
          </div>
        )}
      </div>

      <Sheet
        open={!isDesktop && requestOpen && start != null}
        onClose={() => setRequestOpen(false)}
        labelledBy="request-sheet-title"
        header={<span />}
      >
        {start && (
          <RequestSheetBody
            key={mode}
            start={start}
            end={end ?? start}
            staff={mode === 'add' ? staff : undefined}
            onDone={() => {
              setRequestOpen(false)
              setStart(null)
              setEnd(null)
              if (mode === 'add') {
                setAdded(true)
                load()
              }
            }}
          />
        )}
      </Sheet>

      <Sheet
        open={!isDesktop && openDay != null}
        onClose={() => setOpenDay(null)}
        labelledBy="day-sheet-title"
        header={
          openDay && (
            <h2
              id="day-sheet-title"
              className="title-shadow font-display text-[34px] font-black uppercase leading-9 text-gl-fg [--title-shadow:rgb(var(--rgb-gl-amber))]"
            >
              {fromKey(openDay).toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </h2>
          )
        }
      >
        {openDay && (
          <DaySheetBody
            key={openDay}
            date={openDay}
            info={days[openDay] ?? { status: 'green', notes: null }}
            canEdit={isAdmin}
            onSaved={() => {
              setOpenDay(null)
              load()
            }}
          />
        )}
      </Sheet>
    </div>
  )
}
