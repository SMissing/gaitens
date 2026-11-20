import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { IdeasScreen, type IdeaRow } from '@/components/v2/quick/IdeasScreen'

/** Figma: Ideas (65:606). Same vote maths as GET /api/ideas. */
export default async function IdeasPage() {
  const user = await requireAuth()
  const supabase = createServerClient()

  const { data } = await supabase
    .from('ideas')
    .select('*, votes:idea_votes(vote, userId)')
    .order('createdAt', { ascending: false })

  const rows = (data ?? []) as (IdeaRow & { votes: { vote: number; userId: string }[] | null })[]
  const authorIds = Array.from(new Set(rows.map(r => r.userId)))
  const { data: authors } = authorIds.length && (user.role === 'manager' || user.role === 'admin')
    ? await supabase.from('users').select('id, name').in('id', authorIds)
    : { data: [] as { id: string; name: string }[] }
  const nameById = new Map((authors ?? []).map(a => [a.id, a.name]))

  // Ideas are anonymous to staff, as in V1: no author name or id reaches their browser.
  // Managers and admins see who suggested what.
  const isManager = user.role === 'manager' || user.role === 'admin'
  const ideas: IdeaRow[] = rows.map(({ votes, ...idea }) => ({
    ...idea,
    userId: isManager || idea.userId === user.id ? idea.userId : '',
    voteTotal: (votes ?? []).reduce((sum, v) => sum + (v.vote || 0), 0),
    userVote: ((votes ?? []).find(v => v.userId === user.id)?.vote ?? null) as 1 | -1 | null,
    authorName: isManager ? (nameById.get(idea.userId) ?? null) : idea.userId === user.id ? 'You' : null,
  }))

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere variant="calendar" />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader title="Ideas" backHref="/dashboard" backLabel="Back to Home" accent="rgb(var(--rgb-bassment-orchid))">
          <p className="-mt-3 px-5 pb-4 text-[15px] text-gl-muted lg:px-8">
            Vote for the ones you want. Managers look at the top ideas every month.
          </p>
        </SubPageHeader>
        <div className="px-4 pb-10 lg:px-8">
          <IdeasScreen ideas={ideas} />
        </div>
      </div>
    </div>
  )
}
