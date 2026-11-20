'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Star, Zap } from 'lucide-react'
import { PRACTICE_XP } from '@/lib/training-xp'
import type { QuizQuestion } from '@/types/database'
import { PracticeSession } from '@/components/training/PracticeSession'

/** Mixed practice from finished quizzes. Reuses the V1 PracticeSession flow for now. */
export function PracticeCard({ questions, xp }: { questions: QuizQuestion[]; xp: number }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  if (open) {
    return (
      <PracticeSession
        questions={questions}
        existingXP={xp}
        onComplete={() => {
          setOpen(false)
          router.refresh()
        }}
        onBack={() => setOpen(false)}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex w-full items-center gap-4 rounded-[20px] border border-gl-amber/30 bg-gl-amber/[0.08] px-4 py-4 text-left transition-colors hover:bg-gl-amber/[0.14]"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gl-amber/[0.16] text-gl-amber">
        <Zap className="size-6" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-semibold text-gl-fg">Practice</span>
        <span className="text-[13px] text-gl-muted">{questions.length} questions · keeps your streak going</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-gl-yellow/[0.14] px-2 py-1 text-[11px] font-semibold text-gl-yellow">
        <Star className="size-3" />+{PRACTICE_XP} XP
      </span>
    </button>
  )
}
