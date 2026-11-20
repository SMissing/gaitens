'use client'

/* eslint-disable @next/next/no-img-element -- venue stickers */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { WEEKDAYS, weeklyJobMeta, type WeeklyJob } from '@/lib/v2/weekly-jobs'
import { VENUES } from '@/components/v2/calendar/EventArt'
import { Sheet } from '@/components/v2/ui/Sheet'
import { Surface } from '@/components/v2/ui/primitives'
import { Field, TextArea, TextInput, ToggleRow } from '@/components/v2/ui/form'

const chip = (on: boolean) =>
  cn(
    'flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold',
    on ? 'border-transparent bg-gl-fg text-gl-ink' : 'border-gl-hairline bg-gl-surface text-gl-fg'
  )

function JobForm({ job, onDone }: { job: WeeklyJob | null; onDone: () => void }) {
  const router = useRouter()
  const [title, setTitle] = useState(job?.title ?? '')
  const [venue, setVenue] = useState<string | null>(job?.venue ?? null)
  const [weekday, setWeekday] = useState(job?.weekday ?? 1)
  const [notes, setNotes] = useState(job?.notes ?? '')
  const [active, setActive] = useState(job?.active ?? true)
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send(method: 'POST' | 'PUT' | 'DELETE') {
    if (method !== 'DELETE' && !title.trim()) return setError('Say what the job is.')
    setBusy(method === 'DELETE' ? 'delete' : 'save')
    setError(null)
    const res = await fetch(job ? `/api/maintenance/weekly-jobs/${job.id}` : '/api/maintenance/weekly-jobs', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'DELETE' ? undefined : JSON.stringify({ title: title.trim(), venue, weekday, notes: notes.trim() || null, active }),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.refresh()
    onDone()
  }

  return (
    <div className="flex flex-col gap-4 px-1">
      <h2 id="weekly-job-title" className="text-xl font-bold tracking-[-0.02em] text-gl-fg">
        {job ? 'Edit weekly job' : 'New weekly job'}
      </h2>
      <Field label="Job">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="e.g. Test emergency lighting" />
      </Field>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Where?</span>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={venue == null} onClick={() => setVenue(null)} className={chip(venue == null)}>
            All venues
          </button>
          {VENUES.map(v => (
            <button key={v.key} type="button" aria-pressed={venue === v.name} onClick={() => setVenue(v.name)} className={chip(venue === v.name)}>
              <img src={v.sticker} alt="" width={16} height={16} className="size-4 max-w-none" />
              {v.name}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Due every</span>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d, i) => (
            <button key={d} type="button" aria-pressed={weekday === i + 1} onClick={() => setWeekday(i + 1)} className={chip(weekday === i + 1)}>
              {d.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>
      <Field label="Notes" hint="Optional. What to check, where the kit is.">
        <TextArea value={notes} onChange={e => setNotes(e.target.value)} rows={2} maxLength={1000} />
      </Field>
      {job && <ToggleRow title="On the list" hint="Turn off to pause it without losing it." checked={active} onChange={setActive} />}
      {error && <p className="text-[13px] text-gl-red">{error}</p>}
      <div className="flex gap-2.5">
        {job &&
          (confirmDelete ? (
            <button
              type="button"
              onClick={() => send('DELETE')}
              disabled={busy != null}
              className="flex-1 rounded-[14px] bg-gl-red px-4 py-[15px] text-base font-semibold text-white disabled:opacity-60"
            >
              {busy === 'delete' ? 'Deleting…' : 'Delete for good'}
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-base font-semibold text-gl-fg">
              Delete
            </button>
          ))}
        {!confirmDelete && (
          <button
            type="button"
            onClick={() => send(job ? 'PUT' : 'POST')}
            disabled={busy != null}
            className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-60"
          >
            {busy === 'save' ? 'Saving…' : job ? 'Save' : 'Add job'}
          </button>
        )}
      </div>
    </div>
  )
}

/** Manage › Weekly jobs: the recurring maintenance checklist (Figma note "Edit jobs for maintenance"). */
export function WeeklyJobsEditor({ jobs }: { jobs: WeeklyJob[] }) {
  // undefined = closed, null = new job
  const [editing, setEditing] = useState<WeeklyJob | null | undefined>(undefined)

  return (
    <>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="flex items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95"
        >
          <Plus className="size-5" strokeWidth={2.6} /> Add a weekly job
        </button>
        {jobs.length === 0 ? (
          <Surface className="px-4 py-5 text-[15px] text-gl-muted">Nothing on the list yet.</Surface>
        ) : (
          <Surface>
            {jobs.map((job, i) => (
              <button
                key={job.id}
                type="button"
                onClick={() => setEditing(job)}
                className={cn('flex w-full items-center gap-3 p-3.5 text-left transition-colors hover:bg-white/[0.03]', i > 0 && 'border-t border-white/[0.06]')}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={cn('truncate text-[15px] font-semibold', job.active ? 'text-gl-fg' : 'text-gl-subtle')}>{job.title}</span>
                  <span className="truncate text-[13px] text-gl-muted">{job.active ? weeklyJobMeta(job) : `Paused  ·  ${weeklyJobMeta(job)}`}</span>
                </span>
                {job.active && job.done && (
                  <span className="shrink-0 rounded-full bg-gl-green/[0.14] px-[9px] py-1 text-xs font-semibold text-gl-green">Done this week</span>
                )}
                <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
              </button>
            ))}
          </Surface>
        )}
      </div>
      <Sheet open={editing !== undefined} onClose={() => setEditing(undefined)} labelledBy="weekly-job-title" header={<span />}>
        {editing !== undefined && <JobForm key={editing?.id ?? 'new'} job={editing} onDone={() => setEditing(undefined)} />}
      </Sheet>
    </>
  )
}
