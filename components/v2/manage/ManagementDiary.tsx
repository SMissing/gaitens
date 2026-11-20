'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronRight, Pencil, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Field, TextArea, TextInput, ToggleRow } from '@/components/v2/ui/form'
import { daysBetween, fromKey, toKey, todayKey } from '@/lib/v2/time-off'

type EventType = 'management_meeting' | 'pubwatch' | 'disciplinary' | 'custom'
type Kind = EventType | 'team_meeting'

interface Occurrence {
  occurrenceId: string
  eventId: string
  title: string
  eventType: EventType
  description: string | null
  site: string | null
  date: string
  startTime: string | null
  endTime: string | null
}

/** A row on the diary: a management calendar occurrence or a V2 team meeting. */
interface Entry {
  id: string
  kind: Kind
  title: string
  date: string
  time: string | null
  site: string | null
  description: string | null
  /** Management calendar event id (editable by admins) */
  eventId?: string
  href?: string
}

export interface DiaryMeeting {
  id: string
  title: string
  startsAt: string
  location: string | null
}

const KINDS: Record<Kind, { label: string; dot: string; chip: string }> = {
  management_meeting: { label: 'Management', dot: 'bg-gl-manage', chip: 'border-gl-manage/50 bg-gl-manage/[0.14] text-gl-fg' },
  pubwatch: { label: 'Pubwatch', dot: 'bg-gl-amber', chip: 'border-gl-amber/50 bg-gl-amber/[0.14] text-gl-fg' },
  disciplinary: { label: 'Disciplinary', dot: 'bg-gl-red', chip: 'border-gl-red/50 bg-gl-red/[0.14] text-gl-fg' },
  custom: { label: 'Other', dot: 'bg-gl-learn', chip: 'border-gl-learn/50 bg-gl-learn/[0.14] text-gl-fg' },
  team_meeting: { label: 'Team meeting', dot: 'bg-gl-you', chip: 'border-gl-you/50 bg-gl-you/[0.14] text-gl-fg' },
}

const EVENT_TYPES: EventType[] = ['management_meeting', 'pubwatch', 'disciplinary', 'custom']
const SITES = ['Garrison', 'Spirits', 'Bassment']
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
/** Mon-first labels mapped to JS getDay() numbers */
const REPEAT_DAYS = [
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
  { label: 'Sun', value: 0 },
]

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null)

function dayHeading(key: string, today: string) {
  if (key === today) return 'Today'
  return fromKey(key).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

function Dot({ kind, className }: { kind: Kind; className?: string }) {
  return <span aria-hidden className={cn('block size-1.5 shrink-0 rounded-full', KINDS[kind].dot, className)} />
}

function EntryRow({ entry, onEdit }: { entry: Entry; onEdit?: () => void }) {
  const body = (
    <>
      <span className={cn('w-1 self-stretch rounded-full', KINDS[entry.kind].dot)} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] font-semibold text-gl-fg">{entry.title}</span>
        <span className="truncate text-xs text-gl-muted">
          {[KINDS[entry.kind].label, entry.time, entry.site].filter(Boolean).join('  ·  ')}
        </span>
        {entry.description && <span className="line-clamp-2 text-[13px] text-gl-muted/80">{entry.description}</span>}
      </span>
    </>
  )
  if (entry.href) {
    return (
      <Link href={entry.href} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
        {body}
        <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
      </Link>
    )
  }
  return (
    <div className="flex items-center gap-3 px-3.5 py-3">
      {body}
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${entry.title}`}
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gl-raised text-gl-muted hover:text-gl-fg"
        >
          <Pencil className="size-3.5" />
        </button>
      )}
    </div>
  )
}

interface FormState {
  title: string
  eventType: EventType
  date: string
  startTime: string
  endTime: string
  site: string
  description: string
  repeat: boolean
  weekday: number
  interval: number
  until: string
}

function blankForm(date: string): FormState {
  return {
    title: '',
    eventType: 'management_meeting',
    date,
    startTime: '',
    endTime: '',
    site: '',
    description: '',
    repeat: false,
    weekday: fromKey(date).getDay(),
    interval: 1,
    until: '',
  }
}

/** Add or edit a management calendar event (existing /api/management-calendar/events). */
function EventSheetBody({
  eventId,
  initialDate,
  isAdmin,
  onDone,
}: {
  eventId: string | null
  initialDate: string
  isAdmin: boolean
  onDone: () => void
}) {
  const [form, setForm] = useState<FormState | null>(eventId ? null : blankForm(initialDate))
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm(f => (f ? { ...f, [k]: v } : f))

  useEffect(() => {
    if (!eventId) return
    let cancelled = false
    fetch(`/api/management-calendar/events/${eventId}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(({ event: e }) => {
        if (cancelled) return
        setForm({
          title: e.title,
          eventType: e.eventType,
          date: e.startDate,
          startTime: e.startTime ?? '',
          endTime: e.endTime ?? '',
          site: e.site ?? '',
          description: e.description ?? '',
          repeat: e.recurrence.recurrenceType === 'weekly',
          weekday: e.recurrence.recurrenceWeekday ?? fromKey(e.startDate).getDay(),
          interval: e.recurrence.recurrenceInterval ?? 1,
          until: e.recurrence.recurrenceEndDate ?? '',
        })
      })
      .catch(() => !cancelled && setError('Couldn’t load this event.'))
    return () => {
      cancelled = true
    }
  }, [eventId])

  if (!form) return <p className="px-1 pb-4 text-sm text-gl-muted">{error ?? 'Loading…'}</p>

  async function save() {
    if (!form) return
    if (!form.title.trim()) return setError('Give it a title.')
    if (form.startTime && form.endTime && form.endTime <= form.startTime) return setError('The end time needs to be after the start.')
    setBusy('save')
    setError(null)
    const res = await fetch(eventId ? `/api/management-calendar/events/${eventId}` : '/api/management-calendar/events', {
      method: eventId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title.trim(),
        eventType: form.eventType,
        description: form.description.trim() || null,
        site: form.site.trim() || null,
        startDate: form.date,
        startTime: form.startTime || null,
        endTime: form.endTime || null,
        visible: true,
        recurrence: form.repeat
          ? { recurrenceType: 'weekly', recurrenceWeekday: form.weekday, recurrenceInterval: form.interval, recurrenceEndDate: form.until || null }
          : { recurrenceType: 'none' },
      }),
    }).catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError('That didn’t save. Try again.')
    onDone()
  }

  async function remove() {
    if (!eventId) return
    setBusy('delete')
    const res = await fetch(`/api/management-calendar/events/${eventId}`, { method: 'DELETE' }).catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError('That didn’t delete. Try again.')
    onDone()
  }

  const sites = form.site && !SITES.includes(form.site) ? [...SITES, form.site] : SITES

  return (
    <div className="flex flex-col gap-4 px-1 pb-2">
      <Field label="Title">
        <TextInput value={form.title} onChange={e => set('title', e.target.value)} maxLength={200} placeholder="e.g. Pubwatch, Area manager visit" />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Type</span>
        <div className="flex flex-wrap gap-2">
          {EVENT_TYPES.map(t => (
            <button
              key={t}
              type="button"
              aria-pressed={form.eventType === t}
              onClick={() => set('eventType', t)}
              className={cn(
                'flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors',
                form.eventType === t ? KINDS[t].chip : 'border-gl-hairline bg-gl-surface text-gl-muted hover:text-gl-fg'
              )}
            >
              <Dot kind={t} />
              {KINDS[t].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
        <Field label="Date">
          <TextInput
            type="date"
            value={form.date}
            onChange={e => {
              const date = e.target.value
              setForm(f => (f && date ? { ...f, date, weekday: f.repeat ? f.weekday : fromKey(date).getDay() } : f))
            }}
          />
        </Field>
        <Field label="From">
          <TextInput type="time" value={form.startTime} onChange={e => set('startTime', e.target.value)} />
        </Field>
        <Field label="To">
          <TextInput type="time" value={form.endTime} onChange={e => set('endTime', e.target.value)} />
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Venue</span>
        <div className="flex flex-wrap gap-2">
          {['', ...sites].map(s => (
            <button
              key={s || 'any'}
              type="button"
              aria-pressed={form.site === s}
              onClick={() => set('site', s)}
              className={cn(
                'rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors',
                form.site === s ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-muted hover:text-gl-fg'
              )}
            >
              {s || 'All venues'}
            </button>
          ))}
        </div>
      </div>

      <Field label="Notes">
        <TextArea value={form.description} onChange={e => set('description', e.target.value)} rows={3} maxLength={2000} placeholder="Who's going, what to bring (optional)" />
      </Field>

      <ToggleRow title="Repeats weekly" hint="For standing meetings like Pubwatch" checked={form.repeat} onChange={v => set('repeat', v)} />
      {form.repeat && (
        <div className="flex flex-col gap-3 rounded-2xl border border-gl-hairline bg-gl-surface p-3.5">
          <div className="grid grid-cols-7 gap-1.5">
            {REPEAT_DAYS.map(d => (
              <button
                key={d.value}
                type="button"
                aria-pressed={form.weekday === d.value}
                onClick={() => set('weekday', d.value)}
                className={cn(
                  'rounded-lg py-2 text-xs font-semibold transition-colors',
                  form.weekday === d.value ? 'bg-gl-fg text-gl-ink' : 'bg-gl-raised text-gl-muted hover:text-gl-fg'
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Every">
              <select
                value={form.interval}
                onChange={e => set('interval', Number(e.target.value))}
                className="w-full rounded-[14px] border border-gl-hairline bg-gl-ink p-3.5 text-[15px] text-gl-fg [color-scheme:dark] focus:border-white/35 focus:outline-none"
              >
                {[1, 2, 3, 4].map(n => (
                  <option key={n} value={n}>
                    {n === 1 ? 'Week' : `${n} weeks`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Until">
              <TextInput type="date" value={form.until} min={form.date} onChange={e => set('until', e.target.value)} className="bg-gl-ink" />
            </Field>
          </div>
        </div>
      )}

      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={busy != null}
        className="rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {busy === 'save' ? 'Saving…' : eventId ? 'Save changes' : 'Add to calendar'}
      </button>
      {eventId && isAdmin && (
        <button
          type="button"
          onClick={() => (confirmDelete ? remove() : setConfirmDelete(true))}
          disabled={busy != null}
          className={cn(
            'rounded-[14px] border px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-60',
            confirmDelete ? 'border-gl-red bg-gl-red/15 text-gl-red' : 'border-gl-hairline text-gl-muted hover:text-gl-red'
          )}
        >
          {busy === 'delete' ? 'Deleting…' : confirmDelete ? (form.repeat ? 'Tap again to delete every repeat' : 'Tap again to delete') : 'Delete event'}
        </button>
      )}
    </div>
  )
}

/**
 * Manage · Calendar: the managers' diary. Management calendar events (Pubwatch, management meetings,
 * disciplinaries) on one month grid, with V2 team meetings alongside. Managers add; admins edit and delete.
 */
export function ManagementDiary({ isAdmin, meetings }: { isAdmin: boolean; meetings: DiaryMeeting[] }) {
  const today = todayKey()
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [occurrences, setOccurrences] = useState<Occurrence[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [sheet, setSheet] = useState<{ eventId: string | null; date: string } | null>(null)

  const monthStart = toKey(month)
  const monthEnd = toKey(new Date(month.getFullYear(), month.getMonth() + 1, 0))

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/management-calendar/events?startDate=${monthStart}&endDate=${monthEnd}`, { cache: 'no-store' }).catch(() => null)
    setFailed(!res?.ok)
    setOccurrences(res?.ok ? ((await res.json()).occurrences ?? []) : [])
    setLoading(false)
  }, [monthStart, monthEnd])

  useEffect(() => {
    load()
  }, [load])

  const byDay = useMemo(() => {
    const map = new Map<string, Entry[]>()
    const push = (e: Entry) => map.set(e.date, [...(map.get(e.date) ?? []), e])
    for (const o of occurrences) {
      const from = hhmm(o.startTime)
      const to = hhmm(o.endTime)
      push({
        id: o.occurrenceId,
        kind: o.eventType,
        title: o.title,
        date: o.date,
        time: from ? (to ? `${from}–${to}` : from) : null,
        site: o.site,
        description: o.description,
        eventId: o.eventId,
      })
    }
    for (const m of meetings) {
      const d = new Date(m.startsAt)
      const date = toKey(d)
      if (date < monthStart || date > monthEnd) continue
      push({
        id: `meeting-${m.id}`,
        kind: 'team_meeting',
        title: m.title,
        date,
        time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        site: m.location,
        description: null,
        href: `/meetings/${m.id}`,
      })
    }
    map.forEach(list => list.sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '')))
    return map
  }, [occurrences, meetings, monthStart, monthEnd])

  const cells = useMemo(() => {
    const lead = (month.getDay() + 6) % 7
    return [...Array(lead).fill(null), ...daysBetween(monthStart, monthEnd)] as (string | null)[]
  }, [month, monthStart, monthEnd])

  const isThisMonth = today >= monthStart && today <= monthEnd
  // The agenda: the picked day, or what's left of the month (all of it when browsing another month)
  const agendaDays = Array.from(byDay.keys())
    .filter(k => (selected ? k === selected : !isThisMonth || k >= today))
    .sort()

  const shiftMonth = (n: number) => {
    setSelected(null)
    setMonth(m => new Date(m.getFullYear(), m.getMonth() + n, 1))
  }

  const editHandler = (entry: Entry) =>
    isAdmin && entry.eventId ? () => setSheet({ eventId: entry.eventId!, date: entry.date }) : undefined

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="flex flex-col gap-3 lg:sticky lg:top-6">
        <div className="flex items-center gap-2.5">
          <p className="flex flex-1 items-end gap-2">
            <span className="title-shadow font-display text-[32px] font-black uppercase leading-9 text-gl-fg [--title-shadow:rgb(var(--rgb-bassment-violet))]">
              {month.toLocaleDateString('en-GB', { month: 'long' })}
            </span>
            <span className="pb-1 font-display text-[15px] font-bold text-gl-muted">{month.getFullYear()}</span>
          </p>
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="flex size-8 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg"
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
              <span key={i} className="text-center font-display text-[11px] font-bold tracking-[0.1em] text-gl-subtle">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-[5px]">
            {cells.map((key, i) => {
              if (!key) return <span key={`blank-${i}`} />
              const entries = byDay.get(key) ?? []
              const kinds = Array.from(new Set(entries.map(e => e.kind))).slice(0, 3)
              const isToday = key === today
              const on = key === selected
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelected(on ? null : key)}
                  aria-pressed={on}
                  aria-label={`${fromKey(key).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`}
                  className={cn(
                    'flex h-[46px] flex-col items-center gap-1 rounded-xl border pt-1 transition-colors hover:brightness-125',
                    on ? 'border-transparent bg-gl-fg' : 'border-gl-hairline bg-gl-surface',
                    isToday && !on && 'border-[1.5px] border-gl-manage',
                    key < today && !on && 'opacity-50'
                  )}
                >
                  <span className={cn('font-display text-[19px] font-black leading-6', on ? 'text-gl-ink' : isToday ? 'text-gl-manage' : 'text-gl-fg')}>
                    {fromKey(key).getDate()}
                  </span>
                  <span className="flex gap-[3px]">
                    {kinds.map(k => (
                      <Dot key={k} kind={k} className={cn(on && 'ring-1 ring-gl-ink/30')} />
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-x-3.5 gap-y-1 px-1">
          {(Object.keys(KINDS) as Kind[]).map(k => (
            <span key={k} className="flex items-center gap-[7px] font-display text-xs font-bold uppercase tracking-[0.08em] text-gl-muted">
              <Dot kind={k} className="size-2" />
              {KINDS[k].label}
            </span>
          ))}
        </div>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-gl-manage">
            {selected ? dayHeading(selected, today) : isThisMonth ? 'Coming up this month' : 'This month'}
          </h2>
          <button
            type="button"
            onClick={() => setSheet({ eventId: null, date: selected ?? (isThisMonth ? today : monthStart) })}
            className="flex items-center gap-1.5 rounded-full bg-gl-yellow px-3.5 py-2 text-[13px] font-semibold text-gl-ink hover:brightness-95"
          >
            <Plus className="size-4" />
            Add
          </button>
        </div>

        {failed ? (
          <p className="rounded-[18px] border border-gl-hairline bg-gl-surface px-4 py-5 text-[15px] text-gl-muted">
            Couldn&apos;t load the calendar.{' '}
            <button type="button" onClick={load} className="font-semibold text-gl-fg underline">
              Try again
            </button>
          </p>
        ) : agendaDays.length === 0 ? (
          <p className="rounded-[18px] border border-gl-hairline bg-gl-surface px-4 py-5 text-[15px] text-gl-muted">
            {loading ? 'Loading…' : selected ? 'Nothing on this day.' : 'Nothing else in the diary this month.'}
          </p>
        ) : (
          agendaDays.map(day => (
            <div key={day} className="flex flex-col gap-2">
              {!selected && <h3 className="px-1 text-[13px] font-semibold text-gl-muted">{dayHeading(day, today)}</h3>}
              <div className="divide-y divide-gl-hairline overflow-hidden rounded-[18px] border border-gl-hairline bg-gl-surface">
                {byDay.get(day)!.map(entry => (
                  <EntryRow key={entry.id} entry={entry} onEdit={editHandler(entry)} />
                ))}
              </div>
            </div>
          ))
        )}
        {!isAdmin && occurrences.length > 0 && <p className="px-1 text-xs text-gl-subtle">Only admins can change or remove entries.</p>}
      </section>

      <Sheet
        open={sheet != null}
        onClose={() => setSheet(null)}
        labelledBy="diary-sheet-title"
        header={
          <h2 id="diary-sheet-title" className="title-shadow font-display text-[30px] font-black uppercase leading-9 text-gl-fg [--title-shadow:rgb(var(--rgb-bassment-violet))]">
            {sheet?.eventId ? 'Edit entry' : 'Add to calendar'}
          </h2>
        }
      >
        {sheet && (
          <EventSheetBody
            key={`${sheet.eventId ?? 'new'}-${sheet.date}`}
            eventId={sheet.eventId}
            initialDate={sheet.date}
            isAdmin={isAdmin}
            onDone={() => {
              setSheet(null)
              load()
            }}
          />
        )}
      </Sheet>
    </div>
  )
}
