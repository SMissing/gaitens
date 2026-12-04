import { createAdminClient } from '@/lib/db'
import { isValidQuizQuestion } from '@/lib/brick-breaker-training-quiz'
import { latestCompletions, type CompletionRow } from '@/lib/v2/training-completions'
import type { QuizQuestion, TrainingCourse, UserRole } from '@/types/database'

/**
 * One person's training record, for the printable document at /manage/training/staff/[id].
 * The official record lists required training only: optional modules are left off, done or not.
 * Another venue's modules never appear, even for managers and admins who can open them.
 */
export function onRecord(
  person: { site: string | null },
  course: Pick<TrainingCourse, 'site' | 'requiredScope'>,
) {
  if (course.site !== null && course.site !== person.site) return false
  return isRequiredFor(person, course)
}

/**
 * "all", or "site" for the person's own venue. A module "required for venue" with no venue
 * (older data; the editor no longer allows it) is required at every venue.
 */
function isRequiredFor(person: { site: string | null }, course: Pick<TrainingCourse, 'site' | 'requiredScope'>) {
  if (course.requiredScope === 'all') return true
  return course.requiredScope === 'site' && (course.site === null || course.site === person.site)
}

type Course = Pick<
  TrainingCourse,
  'id' | 'title' | 'description' | 'content' | 'site' | 'requiredScope' | 'category' | 'moduleType' | 'duration' | 'quizQuestions'
>

export interface RecordPerson {
  id: string
  name: string
  role: UserRole
  site: string | null
  active: boolean
  createdAt: string
}

export interface RecordModule {
  id: string
  title: string
  category: string | null
  site: string | null
  required: boolean
  duration: number | null
  /** Plain-text summary: the module's description, or the start of its lesson text */
  summary: string | null
  /** True when summary came from the description field rather than the lesson text */
  hasDescription: boolean
}

export interface CompletedModule extends RecordModule {
  completedAt: string
  /** "4/5" when the score fits the module's current quiz, otherwise null */
  quiz: string | null
}

export interface TrainingRecord {
  person: RecordPerson
  completed: CompletedModule[]
  outstanding: RecordModule[]
  applicable: number
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&nbsp;': ' ',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&ndash;': '–',
  '&mdash;': '—',
  '&lt;': '<',
  '&gt;': '>',
}

/** Sentences that are instructions to the trainee, not a description of the module. */
const INSTRUCTION = /answer the (following )?questions|questions below/i

/**
 * Turn a module's lesson text (HTML or plain) into a short paragraph for the record.
 * Headings are dropped; a line ending in ":" is joined to the list that follows it.
 */
export function summariseLesson(content: string | null | undefined, max = 360): string | null {
  if (!content?.trim()) return null
  const lines = content
    .replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, '\n')
    .replace(/<br\s*\/?>|<\/(p|li|div|ul|ol)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, m => ENTITIES[m.toLowerCase()] ?? ' ')
    .split('\n')
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  let text = ''
  let listMode = false
  for (const line of lines) {
    const sentences = (line.match(/[^.!?]+[.!?]*/g) ?? [line]).map(s => s.trim()).filter(s => s && !INSTRUCTION.test(s))
    const clean = sentences.join(' ')
    if (!clean) continue
    if (!text) text = clean
    else if (listMode) text += (text.endsWith(':') ? ' ' : '; ') + clean.replace(/[.;]$/, '')
    else text += ' ' + clean
    // List items rarely end in a full stop; a full sentence ends the list
    listMode = clean.endsWith(':') || (listMode && !/[.!?]$/.test(clean))
    if (text.length >= max) break
  }
  text = text.replace(/:$/, '').trim()
  if (!text) return null
  if (text.length <= max) return /[.!?]$/.test(text) ? text : `${text}.`
  const cut = text.slice(0, max)
  const sentenceEnd = cut.lastIndexOf('. ')
  if (sentenceEnd > max * 0.5) return cut.slice(0, sentenceEnd + 1)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`
}

function toModule(person: RecordPerson, c: Course): RecordModule {
  const description = c.description?.replace(/\s+/g, ' ').trim()
  return {
    id: c.id,
    title: c.title.trim(),
    category: c.category,
    site: c.site,
    required: isRequiredFor(person, c),
    duration: c.duration,
    summary: description || summariseLesson(c.content),
    hasDescription: Boolean(description),
  }
}

function quizScore(score: number | null, questions: QuizQuestion[] | null): string | null {
  const total = (questions ?? []).filter(isValidQuizQuestion).length
  if (score == null || !total || score > total) return null
  return `${score}/${total}`
}

export async function getTrainingRecord(userId: string): Promise<TrainingRecord | null> {
  const supabase = createAdminClient()
  const [{ data: person }, { data: courses }, { data: rows }] = await Promise.all([
    supabase.from('users').select('id, name, role, site, active, createdAt').eq('id', userId).maybeSingle(),
    supabase
      .from('training_courses')
      .select('id, title, description, content, site, requiredScope, category, moduleType, duration, quizQuestions')
      .eq('active', true)
      .order('title'),
    supabase.from('training_completions').select('userId, courseId, completedAt, expiresAt, score').eq('userId', userId),
  ])
  if (!person) return null
  const p = person as RecordPerson

  const completions = (rows ?? []) as (CompletionRow & { score: number | null })[]
  const latest = latestCompletions(completions) as Map<string, CompletionRow & { score: number | null }>
  const applicable = ((courses ?? []) as Course[]).filter(c => onRecord(p, c))

  const completed: CompletedModule[] = []
  const outstanding: RecordModule[] = []
  for (const c of applicable) {
    const done = latest.get(`${p.id}:${c.id}`)
    const mod = toModule(p, c)
    if (done) {
      completed.push({
        ...mod,
        completedAt: done.completedAt,
        quiz: quizScore(done.score, c.quizQuestions),
      })
    } else {
      outstanding.push(mod)
    }
  }
  completed.sort((a, b) => a.completedAt.localeCompare(b.completedAt))
  outstanding.sort((a, b) => a.title.localeCompare(b.title))
  return { person: p, completed, outstanding, applicable: applicable.length }
}

/** Completed and applicable counts for everyone, for the staff picker. */
export async function getTrainingCounts(
  people: { id: string; role: UserRole; site: string | null }[],
  completions: CompletionRow[],
) {
  const { data: courses } = await createAdminClient()
    .from('training_courses')
    .select('id, site, requiredScope')
    .eq('active', true)
  const mods = (courses ?? []) as Pick<TrainingCourse, 'id' | 'site' | 'requiredScope'>[]
  const done = new Set(latestCompletions(completions).keys())
  const counts: Record<string, string> = {}
  for (const p of people) {
    const mine = mods.filter(m => onRecord(p, m))
    const finished = mine.filter(m => done.has(`${p.id}:${m.id}`)).length
    counts[p.id] = `${finished} of ${mine.length} required`
  }
  return counts
}
