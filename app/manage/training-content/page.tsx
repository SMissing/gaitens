import Link from 'next/link'
import { ChevronRight, Plus } from 'lucide-react'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import type { TrainingCourse } from '@/types/database'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { SectionLabel, Surface } from '@/components/v2/ui/primitives'

/** Manage · Training content: every module, grouped by course (category). */
export default async function TrainingContentPage() {
  await requireManager()
  const { data } = await createServerClient().from('training_courses').select('*').eq('active', true).order('createdAt')
  const modules = (data ?? []) as TrainingCourse[]
  const groups = new Map<string, TrainingCourse[]>()
  for (const m of modules) {
    const key = m.category?.trim() || 'General'
    groups.set(key, [...(groups.get(key) ?? []), m])
  }

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="learn" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Training content"
          backHref="/manage/training"
          backLabel="Back to Team training"
          accent="rgb(var(--rgb-bassment-violet))"
          compact
          action={
            <Link href="/manage/training-content/new" className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg hover:bg-white/15">
              <Plus className="size-4" />
              New module
            </Link>
          }
        />
        <div className="stagger-in flex flex-col gap-6 px-4 pb-10 lg:px-8">
          {Array.from(groups.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, list]) => (
              <section key={name}>
                <SectionLabel className="text-gl-learn">{name}</SectionLabel>
                <Surface>
                  <ul className="divide-y divide-gl-hairline">
                    {list.map(m => (
                      <li key={m.id}>
                        <Link href={`/manage/training-content/${m.id}`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-white/[0.03]">
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-[15px] font-semibold text-gl-fg">{m.title}</span>
                            <span className="truncate text-xs text-gl-muted">
                              {[
                                m.moduleType === 'video' ? 'Video' : m.moduleType === 'guide' ? 'Video + reading' : 'Reading',
                                m.site ?? 'All venues',
                                m.requiredScope === 'all' ? 'Required for all' : m.requiredScope === 'site' ? 'Required for venue' : null,
                                (m.quizQuestions ?? []).length ? `${m.quizQuestions.length} question quiz` : null,
                              ]
                                .filter(Boolean)
                                .join('  ·  ')}
                            </span>
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-gl-subtle" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Surface>
              </section>
            ))}
          {modules.length === 0 && <Surface className="px-4 py-5 text-[15px] text-gl-muted">No modules yet.</Surface>}
        </div>
      </div>
    </div>
  )
}
