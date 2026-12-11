'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { emptySection, htmlToSections, sectionsToHtml, type ContentSection } from '@/lib/v2/training-content'
import { Field, TextArea, TextInput } from '@/components/v2/ui/form'
import { Surface } from '@/components/v2/ui/primitives'
import type { QuizQuestion, TrainingCourse } from '@/types/database'

const TYPES = [
  { value: 'text', label: 'Reading' },
  { value: 'video', label: 'Video' },
  { value: 'guide', label: 'Video + reading' },
] as const
const SITES = [null, 'Garrison', 'Spirits', 'Bassment', 'Security'] as const
const REQUIRED = [
  { value: 'none', label: 'Optional' },
  { value: 'site', label: 'Required for venue' },
  { value: 'all', label: 'Required for all' },
] as const

function Segmented<T extends string | null>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" className="flex rounded-xl border border-gl-hairline bg-gl-surface p-[3px]">
      {options.map(o => (
        <button
          key={o.label}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn('flex-1 rounded-[9px] px-1 py-2 text-[13px] font-semibold', value === o.value ? 'bg-gl-fg text-gl-ink' : 'text-gl-muted')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Manage · Training content: one module's lesson pages, video and quiz (same fields as V1). */
export function ModuleEditor({ module, categories }: { module?: TrainingCourse; categories: string[] }) {
  const router = useRouter()
  const [title, setTitle] = useState(module?.title ?? '')
  const [description, setDescription] = useState(module?.description ?? '')
  const [type, setType] = useState<TrainingCourse['moduleType']>(module?.moduleType ?? 'text')
  /** All the module's videos in order; the first is saved as videoUrl (the one the live app shows) */
  const [videos, setVideos] = useState<string[]>(() => {
    const list = [module?.videoUrl ?? '', ...(module?.extraVideoUrls ?? [])].filter((u, i) => i === 0 || u.trim())
    return list.length ? list : ['']
  })
  const [sections, setSections] = useState<ContentSection[]>(() => htmlToSections(module?.content))
  const [site, setSite] = useState<string | null>(module?.site ?? null)
  const [category, setCategory] = useState(module?.category ?? '')
  const [required, setRequired] = useState<'none' | 'site' | 'all'>(module?.requiredScope ?? 'none')
  const [duration, setDuration] = useState(module?.duration ? String(module.duration) : '')
  const [quiz, setQuiz] = useState<QuizQuestion[]>(module?.quizQuestions ?? [])
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setSection = (i: number, patch: Partial<ContentSection>) => setSections(s => s.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const setQuestion = (i: number, patch: Partial<QuizQuestion>) => setQuiz(q => q.map((x, j) => (j === i ? { ...x, ...patch } : x)))

  async function save() {
    if (!title.trim()) return setError('Give the module a title.')
    const videoLinks = videos.map(v => v.trim()).filter(Boolean)
    if (type !== 'text' && !videoLinks.length) return setError('Add the video link.')
    if (type !== 'text' && videoLinks.some(v => !/^https?:\/\//i.test(v))) return setError('Each video link needs to start with https://')
    const badQ = quiz.findIndex(q => !q.question.trim() || q.options.filter(o => o.trim()).length < 2 || !q.options[q.correctAnswer]?.trim())
    if (badQ >= 0) return setError(`Question ${badQ + 1} needs a question, at least two answers, and the right answer ticked.`)
    if (required === 'site' && !site) return setError('Pick a venue, or make it required for everyone.')
    setBusy('save')
    setError(null)
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      videoUrl: type === 'text' ? null : videoLinks[0],
      extraVideoUrls: type === 'text' ? [] : videoLinks.slice(1),
      content: type === 'video' ? '' : sectionsToHtml(sections),
      moduleType: type,
      site,
      category: category.trim() || null,
      requiredScope: required,
      duration: duration ? parseInt(duration, 10) : null,
      quizQuestions: quiz.map(q => ({ ...q, options: q.options.map(o => o.trim()) })),
    }
    const res = await fetch(module ? `/api/training/${module.id}` : '/api/training', {
      method: module ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(null)
    if (!res?.ok) return setError(data?.error ?? 'That didn’t save. Try again.')
    router.push('/manage/training-content')
    router.refresh()
  }

  async function remove() {
    if (!module) return
    setBusy('delete')
    const res = await fetch(`/api/training/${module.id}`, { method: 'DELETE' }).catch(() => null)
    setBusy(null)
    if (!res?.ok) {
      setConfirmDelete(false)
      return setError('That didn’t delete.')
    }
    router.push('/manage/training-content')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Title">
        <TextInput value={title} onChange={e => setTitle(e.target.value)} maxLength={200} />
      </Field>
      <Field label="Short description">
        <TextInput value={description} onChange={e => setDescription(e.target.value)} maxLength={300} />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Type</span>
        <Segmented options={TYPES.map(t => ({ value: t.value, label: t.label }))} value={type} onChange={setType} />
      </div>
      {type !== 'text' && (
        <section className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-gl-fg">{videos.length > 1 ? 'Videos' : 'Video link'}</span>
            <span className="text-xs text-gl-subtle">YouTube and Vimeo links work, or a direct video file. Staff watch them in this order, before the reading.</span>
          </div>
          {videos.map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              {videos.length > 1 && <span className="w-5 shrink-0 text-center text-xs font-semibold text-gl-subtle">{i + 1}</span>}
              <TextInput
                value={v}
                onChange={e => setVideos(list => list.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder="https://"
                aria-label={`Video ${i + 1} link`}
              />
              {videos.length > 1 && (
                <button type="button" onClick={() => setVideos(list => list.filter((_, j) => j !== i))} aria-label={`Remove video ${i + 1}`} className="shrink-0 p-1 text-gl-subtle hover:text-gl-fg">
                  <X className="size-4" />
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => setVideos(list => [...list, ''])} className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-white/20 px-4 py-3 text-sm font-semibold text-gl-muted hover:text-gl-fg">
            <Plus className="size-4" /> Add another video
          </button>
        </section>
      )}

      {type !== 'video' && (
        <section className="flex flex-col gap-2.5">
          <span className="text-sm font-semibold text-gl-fg">Pages</span>
          {sections.map((s, i) => (
            <Surface key={i} className="flex flex-col gap-2 p-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gl-subtle">Page {i + 1}</span>
                {sections.length > 1 && (
                  <button type="button" onClick={() => setSections(x => x.filter((_, j) => j !== i))} aria-label="Remove page" className="ml-auto p-1 text-gl-subtle hover:text-gl-fg">
                    <X className="size-4" />
                  </button>
                )}
              </div>
              <TextInput value={s.title} onChange={e => setSection(i, { title: e.target.value })} placeholder="Heading" aria-label={`Page ${i + 1} heading`} />
              <TextArea value={s.body} onChange={e => setSection(i, { body: e.target.value })} rows={5} placeholder="Text. Leave a blank line between paragraphs." aria-label={`Page ${i + 1} text`} />
            </Surface>
          ))}
          <button type="button" onClick={() => setSections(s => [...s, emptySection()])} className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-white/20 px-4 py-3 text-sm font-semibold text-gl-muted hover:text-gl-fg">
            <Plus className="size-4" /> Add a page
          </button>
        </section>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Who it&apos;s for</span>
        <Segmented options={SITES.map(s => ({ value: s, label: s ?? 'All' }))} value={site} onChange={setSite} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-gl-fg">Required?</span>
        <Segmented options={REQUIRED.map(r => ({ value: r.value, label: r.label }))} value={required} onChange={setRequired} />
      </div>
      <div className="flex gap-2.5">
        <Field label="Course" hint="Groups units on the Learn path." className="flex-[2]">
          <TextInput value={category} onChange={e => setCategory(e.target.value)} list="course-names" maxLength={80} />
          <datalist id="course-names">
            {categories.map(c => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Minutes" className="flex-1">
          <TextInput type="number" min={1} value={duration} onChange={e => setDuration(e.target.value)} />
        </Field>
      </div>

      <section className="flex flex-col gap-2.5">
        <span className="text-sm font-semibold text-gl-fg">Quiz {quiz.length > 0 && <span className="text-gl-muted">· all answers must be right to pass</span>}</span>
        {quiz.map((q, i) => (
          <Surface key={i} className="flex flex-col gap-2 p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gl-subtle">Question {i + 1}</span>
              <button type="button" onClick={() => setQuiz(x => x.filter((_, j) => j !== i))} aria-label="Remove question" className="ml-auto p-1 text-gl-subtle hover:text-gl-fg">
                <X className="size-4" />
              </button>
            </div>
            <TextInput value={q.question} onChange={e => setQuestion(i, { question: e.target.value })} placeholder="Question" aria-label={`Question ${i + 1}`} />
            {q.options.map((o, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <button
                  type="button"
                  role="radio"
                  aria-checked={q.correctAnswer === oi}
                  aria-label={`Answer ${oi + 1} is correct`}
                  onClick={() => setQuestion(i, { correctAnswer: oi })}
                  className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold', q.correctAnswer === oi ? 'bg-gl-green text-gl-ink' : 'bg-gl-raised text-gl-muted')}
                >
                  {'ABCD'[oi]}
                </button>
                <TextInput value={o} onChange={e => setQuestion(i, { options: q.options.map((x, j) => (j === oi ? e.target.value : x)) })} placeholder={`Answer ${oi + 1}`} aria-label={`Answer ${oi + 1}`} />
              </div>
            ))}
            <p className="text-xs text-gl-subtle">Tap a letter to mark the right answer.</p>
          </Surface>
        ))}
        <button
          type="button"
          onClick={() => setQuiz(q => [...q, { question: '', options: ['', '', '', ''], correctAnswer: 0 }])}
          className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-white/20 px-4 py-3 text-sm font-semibold text-gl-muted hover:text-gl-fg"
        >
          <Plus className="size-4" /> Add a question
        </button>
      </section>

      {error && <p className="text-[13px] text-gl-red">{error}</p>}

      <div className="sticky bottom-[calc(78px+max(env(safe-area-inset-bottom),12px))] z-10 -mx-4 flex gap-2.5 bg-gradient-to-t from-gl-ink via-gl-ink/90 to-transparent px-4 pb-1 pt-4 lg:bottom-6">
        {module &&
          (confirmDelete ? (
            <button type="button" onClick={remove} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-red px-4 py-[15px] text-base font-semibold text-white disabled:opacity-60">
              {busy === 'delete' ? 'Deleting…' : 'Delete module'}
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} aria-label="Delete module" className="rounded-[14px] bg-gl-raised px-4 py-[15px] text-gl-fg">
              <Trash2 className="size-5" />
            </button>
          ))}
        {!confirmDelete && (
          <button type="button" onClick={save} disabled={busy != null} className="flex-1 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink disabled:opacity-60">
            {busy === 'save' ? 'Saving…' : module ? 'Save module' : 'Add module'}
          </button>
        )}
      </div>
    </div>
  )
}
