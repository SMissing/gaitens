'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Check, Flame, RotateCcw, Star, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  calculateCourseXP,
  clearResumeState,
  hasResumeState,
  recordTrainingActivity,
  saveResumeState,
  updateStreak,
} from '@/lib/training-xp'
import { SFX } from '@/lib/training-sfx'
import { lessonPages, moduleVideos, type TrainingModule } from '@/lib/v2/learn'
import type { QuizQuestion } from '@/types/database'
import { Sheet } from '@/components/v2/ui/Sheet'

type Step = 'content' | 'choice' | 'quiz' | 'results' | 'review' | 'completed'

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

const yellowBtn =
  'flex w-full items-center justify-center gap-2 rounded-[14px] bg-gl-yellow px-4 py-[15px] text-base font-semibold text-gl-ink transition-[filter] hover:brightness-95 disabled:opacity-40'
const greyBtn =
  'flex w-full items-center justify-center gap-2 rounded-[14px] bg-gl-raised px-4 py-[15px] text-base font-semibold text-gl-fg transition-colors hover:bg-white/15'

function embedUrl(url: string) {
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    return url.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')
  }
  // Vimeo page links (vimeo.com/123, vimeo.com/channels/x/123, vimeo.com/123/abcdef for unlisted)
  // can't go in a <video> tag: they are web pages, so use Vimeo's player instead.
  const vimeo = url.match(/vimeo\.com\/(?:.*\/)?(\d+)(?:\/([0-9a-f]+))?/i)
  if (vimeo) {
    const [, id, hash] = vimeo
    return `https://player.vimeo.com/video/${id}${hash ? `?h=${hash}` : ''}`
  }
  return null
}

/**
 * Figma: Lesson (106:1743), Quiz question (106:1895), Lesson done (106:2032).
 * Same behaviour as V1 CoursePage: pages, then a quiz that needs every answer right,
 * then POST /api/training/complete. Full screen over the app shell.
 */
export function LessonPlayer({
  module: m,
  courseName,
  unitNumber,
  unitCount,
  returnTo,
  streakStart,
}: {
  module: TrainingModule
  courseName: string
  unitNumber: number
  unitCount: number
  returnTo: string
  streakStart: number
}) {
  const router = useRouter()
  const questions = (m.quizQuestions ?? []) as QuizQuestion[]
  const hasQuiz = questions.length > 0
  const videos = useMemo(() => moduleVideos(m), [m])
  const pages = useMemo(() => lessonPages(m.content), [m.content])
  const totalContent = videos.length + pages.length
  const xpReward = calculateCourseXP(m.duration)

  const [step, setStep] = useState<Step>('content')
  const [page, setPage] = useState(0)
  const [qIdx, setQIdx] = useState(0)
  const [answers, setAnswers] = useState<(number | undefined)[]>(() => questions.map(() => undefined))
  const [checking, setChecking] = useState(false)
  const [score, setScore] = useState(0)
  /** Correct answers on the first go, for the "Correct" stat */
  const [firstScore, setFirstScore] = useState<number | null>(null)
  const [streak, setStreak] = useState(streakStart)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exitOpen, setExitOpen] = useState(false)
  const mounted = useRef(true)

  // Every video comes first, one per page, then the reading pages
  const isVideoPage = page < videos.length
  const video = isVideoPage ? videos[page] : null
  const textIdx = page - videos.length
  const isLastPage = totalContent === 0 || page >= totalContent - 1
  const q = questions[qIdx]
  const answer = answers[qIdx]
  const isLastQ = qIdx === questions.length - 1

  useEffect(() => {
    mounted.current = true
    SFX.preloadAll()
    if (hasResumeState(m.id) && hasQuiz) setStep(totalContent > 0 ? 'choice' : 'quiz')
    return () => {
      mounted.current = false
    }
  }, [m.id, hasQuiz, totalContent])

  useEffect(() => {
    if (isLastPage && totalContent > 0 && hasQuiz) saveResumeState(m.id)
  }, [isLastPage, totalContent, m.id, hasQuiz])

  const progress =
    step === 'quiz'
      ? ((qIdx + (checking ? 1 : 0)) / questions.length) * 100
      : step === 'content'
        ? totalContent
          ? ((page + 1) / totalContent) * 100
          : 50
        : 100

  async function complete(withScore?: number) {
    setSaving(true)
    setError(null)
    const res = await fetch('/api/training/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(withScore != null ? { courseId: m.id, score: withScore } : { courseId: m.id }),
    }).catch(() => null)
    if (!mounted.current) return
    setSaving(false)
    if (!res?.ok) {
      const data = await res?.json().catch(() => null)
      return setError(data?.error ?? 'That didn’t save. Try again.')
    }
    clearResumeState(m.id)
    setStreak(updateStreak())
    setStep('completed')
    SFX.complete()
    recordTrainingActivity()
      .then(s => mounted.current && setStreak(s))
      .catch(() => {})
  }

  function check() {
    if (answer === undefined) return
    setChecking(true)
    if (answer === q.correctAnswer) SFX.correct()
    else SFX.wrong()
  }

  function next() {
    if (!isLastQ) {
      setQIdx(i => i + 1)
      setChecking(false)
      return
    }
    const correct = questions.reduce((n, qq, i) => n + (answers[i] === qq.correctAnswer ? 1 : 0), 0)
    setScore(correct)
    if (firstScore == null) setFirstScore(correct)
    setChecking(false)
    if (correct === questions.length) {
      SFX.victory()
      complete(correct)
    } else {
      SFX.fail()
      setStep('results')
    }
  }

  function retry() {
    setQIdx(0)
    setAnswers(questions.map(() => undefined))
    setChecking(false)
    setStep('quiz')
  }

  const leave = () => router.push(returnTo)

  const topBar = (
    <div className="flex items-center gap-3 px-4 pb-3 pt-[max(env(safe-area-inset-top),16px)]">
      <button
        type="button"
        onClick={() => setExitOpen(true)}
        aria-label="Leave lesson"
        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gl-hairline bg-gl-surface text-gl-fg"
      >
        <X className="size-[18px]" />
      </button>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gl-raised" role="progressbar" aria-valuenow={Math.round(progress)}>
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-gl-learn to-[#1ED1EA]"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </div>
      <span className="flex shrink-0 items-center gap-1 rounded-full border border-gl-hairline bg-gl-surface px-2.5 py-1 text-[13px] font-semibold text-gl-fg">
        <Star className="size-3.5 text-gl-yellow" strokeWidth={2.6} />+{xpReward}
      </span>
    </div>
  )

  const kicker = (text: string, className = 'text-gl-learn') => (
    <p className={cn('font-display text-sm font-bold uppercase tracking-[0.1em]', className)}>{text}</p>
  )

  let body: ReactNode
  let footer: ReactNode = null

  if (step === 'choice') {
    body = (
      <div className="flex flex-1 flex-col justify-center gap-6 px-5">
        {kicker('Pick up where you left off')}
        <h1 className="title-shadow font-display text-[40px] font-black uppercase leading-[40px] text-gl-fg [--title-shadow:rgb(var(--rgb-spirits-cyan))]">
          {m.title}
        </h1>
        <p className="text-[15px] text-gl-muted">You&apos;ve read this before. Go straight to the quiz or read it again.</p>
      </div>
    )
    footer = (
      <>
        <button type="button" onClick={() => setStep('quiz')} className={yellowBtn}>
          Go to the quiz <ArrowRight className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            clearResumeState(m.id)
            setPage(0)
            setStep('content')
          }}
          className={greyBtn}
        >
          Read it again
        </button>
      </>
    )
  } else if (step === 'completed') {
    const pct = hasQuiz && firstScore != null ? Math.round((firstScore / questions.length) * 100) : null
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
        <div className="relative flex size-[220px] items-center justify-center">
          <span
            aria-hidden
            className="absolute inset-0 rounded-full opacity-60"
            style={{ backgroundImage: 'repeating-radial-gradient(circle, transparent 0 9px, rgb(0 174 239 / 0.6) 9px 11px)' }}
          />
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14 }}
            className="relative flex size-[110px] items-center justify-center rounded-full bg-gl-learn text-gl-ink shadow-[4px_4px_0_rgb(var(--rgb-bassment-violet))]"
          >
            <Star className="size-12" strokeWidth={2} />
          </motion.span>
        </div>
        <div>
          <h1 className="title-shadow font-display text-[52px] font-black uppercase leading-[52px] text-gl-fg [--title-shadow:rgb(var(--rgb-spirits-cyan))]">
            Lesson done
          </h1>
          <p className="pt-1 text-[15px] text-gl-muted">{`${courseName}  ·  unit ${unitNumber} of ${unitCount}`}</p>
        </div>
        <div className="grid w-full max-w-sm grid-cols-3 gap-2.5">
          <div className="flex flex-col items-center gap-1 rounded-2xl border border-gl-learn/40 bg-gl-learn/[0.08] py-3">
            <span className="flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-[0.08em] text-gl-learn">
              <Star className="size-3" /> XP earned
            </span>
            <span className="font-display text-3xl font-black text-gl-fg">+{xpReward}</span>
          </div>
          <div className="flex flex-col items-center gap-1 rounded-2xl border border-gl-green/40 bg-gl-green/[0.08] py-3">
            <span className="flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-[0.08em] text-gl-green">
              <Check className="size-3" /> Correct
            </span>
            <span className="font-display text-3xl font-black text-gl-fg">{pct != null ? `${pct}%` : '–'}</span>
          </div>
          <div className="flex flex-col items-center gap-1 rounded-2xl border border-gl-red/40 bg-gl-red/[0.08] py-3">
            <span className="flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-[0.08em] text-gl-red">
              <Flame className="size-3" /> Streak
            </span>
            <span className="font-display text-3xl font-black text-gl-fg">{streak}</span>
          </div>
        </div>
      </div>
    )
    footer = (
      <button
        type="button"
        onClick={() => {
          router.push(returnTo)
          router.refresh()
        }}
        className={yellowBtn}
      >
        Continue
      </button>
    )
  } else if (step === 'results') {
    body = (
      <div className="flex flex-1 flex-col justify-center gap-4 px-5">
        {kicker('Quiz', 'text-gl-you')}
        <h1 className="title-shadow font-display text-[48px] font-black uppercase leading-[48px] text-gl-fg [--title-shadow:rgb(var(--rgb-garrison-pink))]">
          Almost
        </h1>
        <p className="text-[15px] text-gl-muted">
          {score} of {questions.length} right. You need them all to finish the unit. Check what you missed and go again.
        </p>
      </div>
    )
    footer = (
      <>
        <button type="button" onClick={retry} className={yellowBtn}>
          <RotateCcw className="size-5" /> Try again
        </button>
        <button type="button" onClick={() => setStep('review')} className={greyBtn}>
          Review my answers
        </button>
      </>
    )
  } else if (step === 'review') {
    body = (
      <div className="flex flex-col gap-5 px-5 pb-6">
        {kicker('Your answers', 'text-gl-you')}
        {questions.map((qq, qi) => (
          <div key={qi} className="flex flex-col gap-2">
            <p className="text-[15px] font-semibold text-gl-fg">{`${qi + 1}. ${qq.question}`}</p>
            {qq.options.map((opt, oi) => {
              const right = oi === qq.correctAnswer
              const mine = oi === answers[qi]
              return (
                <div
                  key={oi}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm',
                    right && 'border-gl-green/50 bg-gl-green/10 text-gl-fg',
                    mine && !right && 'border-gl-red/50 bg-gl-red/10 text-gl-fg',
                    !right && !mine && 'border-gl-hairline text-gl-subtle'
                  )}
                >
                  <span className="flex-1">{opt}</span>
                  {right && <span className="text-xs font-semibold text-gl-green">Correct</span>}
                  {mine && !right && <span className="text-xs font-semibold text-gl-red">Your answer</span>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    )
    footer = (
      <button type="button" onClick={retry} className={yellowBtn}>
        <RotateCcw className="size-5" /> Try again
      </button>
    )
  } else if (step === 'quiz' && q) {
    const right = answer === q.correctAnswer
    body = (
      <div className="flex flex-col gap-4 px-5 pb-6">
        {kicker(`Question ${qIdx + 1} of ${questions.length}`, 'text-gl-you')}
        <AnimatePresence mode="wait">
          <motion.div
            key={qIdx}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            <h1 className="text-[22px] font-bold leading-7 tracking-[-0.02em] text-gl-fg">{q.question}</h1>
            <div role="radiogroup" className="flex flex-col gap-2.5">
              {q.options.map((opt, oi) => {
                const selected = answer === oi
                const correct = oi === q.correctAnswer
                return (
                  <button
                    key={oi}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={checking}
                    onClick={() => setAnswers(a => a.map((v, i) => (i === qIdx ? oi : v)))}
                    className={cn(
                      'flex items-center gap-3.5 rounded-2xl border bg-gl-surface px-3.5 py-3.5 text-left text-[15px] font-medium text-gl-fg transition-colors',
                      !checking && selected && 'border-2 border-gl-fg',
                      !checking && !selected && 'border-gl-hairline hover:border-white/20',
                      checking && correct && 'border-2 border-gl-green bg-gl-green/10',
                      checking && selected && !correct && 'border-2 border-gl-red bg-gl-red/10',
                      checking && !correct && !selected && 'border-gl-hairline opacity-60'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold',
                        checking && correct
                          ? 'bg-gl-green text-gl-ink'
                          : checking && selected
                            ? 'bg-gl-red text-white'
                            : selected
                              ? 'bg-gl-fg text-gl-ink'
                              : 'bg-gl-raised text-gl-muted'
                      )}
                    >
                      {LETTERS[oi]}
                    </span>
                    {opt}
                  </button>
                )
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    )
    footer = checking ? (
      <div
        className={cn(
          '-mx-4 -mb-[max(24px,env(safe-area-inset-bottom))] flex flex-col gap-3 rounded-t-[28px] border-t px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-5',
          right ? 'border-gl-green/30 bg-[#0f2a1d]' : 'border-gl-red/30 bg-[#2a1212]'
        )}
      >
        <p className={cn('flex items-center gap-2 text-2xl font-bold', right ? 'text-gl-green' : 'text-gl-red')}>
          <span className={cn('flex size-8 items-center justify-center rounded-full text-gl-ink', right ? 'bg-gl-green' : 'bg-gl-red')}>
            {right ? <Check className="size-5" strokeWidth={3} /> : <X className="size-5" strokeWidth={3} />}
          </span>
          {right ? 'Nice one!' : 'Not quite'}
        </p>
        {!right && <p className="text-sm text-gl-fg/80">The answer is: {q.options[q.correctAnswer]}</p>}
        <button type="button" onClick={next} disabled={saving} className={yellowBtn}>
          {saving ? 'Saving…' : isLastQ ? 'Finish' : 'Continue'}
        </button>
      </div>
    ) : (
      <button type="button" onClick={check} disabled={answer === undefined} className={yellowBtn}>
        Check
      </button>
    )
  } else {
    body = (
      <div className="flex flex-col gap-4 px-5 pb-6">
        {kicker(`${courseName}  ·  unit ${unitNumber}`)}
        {page === 0 && (
          <h1 className="title-shadow font-display text-[40px] font-black uppercase leading-[40px] text-gl-fg [--title-shadow:rgb(var(--rgb-spirits-cyan))]">
            {m.title}
          </h1>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-4"
          >
            {video && (
              <>
                {page === 0 && m.description && <p className="text-[15px] text-gl-muted">{m.description}</p>}
                {videos.length > 1 && (
                  <p className="text-sm font-semibold text-gl-subtle">
                    Video {page + 1} of {videos.length}
                  </p>
                )}
                <div className="relative aspect-video w-full overflow-hidden rounded-[20px] border border-gl-hairline bg-black">
                  {embedUrl(video) ? (
                    <iframe src={embedUrl(video)!} className="absolute inset-0 size-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen title={`${m.title}, video ${page + 1}`} />
                  ) : (
                    <video src={video} controls className="size-full" title={`${m.title}, video ${page + 1}`} />
                  )}
                </div>
              </>
            )}
            {!isVideoPage && pages[textIdx] && (
              <div
                className="prose prose-invert max-w-none text-[16px] leading-[25px] text-gl-muted [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-black [&_h2]:uppercase [&_h2]:text-gl-fg [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-gl-fg [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:text-gl-fg [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: pages[textIdx] }}
              />
            )}
            {totalContent === 0 && <p className="text-[15px] text-gl-muted">{m.description ?? 'Nothing to read for this unit.'}</p>}
          </motion.div>
        </AnimatePresence>
      </div>
    )
    footer = (
      <div className="flex gap-2.5">
        {page > 0 && (
          <button type="button" onClick={() => setPage(p => p - 1)} className="rounded-[14px] bg-gl-raised px-5 text-base font-semibold text-gl-fg">
            Back
          </button>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={() => (!isLastPage ? setPage(p => p + 1) : hasQuiz ? setStep('quiz') : complete())}
          className={yellowBtn}
        >
          {saving ? 'Saving…' : !isLastPage ? 'Got it' : hasQuiz ? 'Start the quiz' : 'Finish unit'}
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-gl-ink">
      {step !== 'completed' && step !== 'choice' && topBar}
      {(step === 'completed' || step === 'choice') && <div className="pt-[max(env(safe-area-inset-top),16px)]" />}
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col overflow-y-auto">{body}</div>
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-2.5 px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-3">
        {error && <p className="text-center text-[13px] text-gl-red">{error}</p>}
        {footer}
      </div>
      <Sheet open={exitOpen} onClose={() => setExitOpen(false)} title="Leave this lesson?" className="gap-2.5">
        <p className="px-1 pb-2 text-[15px] text-gl-muted">Your place is saved, so you can come back to it.</p>
        <button type="button" onClick={() => setExitOpen(false)} className={yellowBtn}>
          Keep going
        </button>
        <button type="button" onClick={leave} className={greyBtn}>
          Leave
        </button>
      </Sheet>
    </div>
  )
}
