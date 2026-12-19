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
  // Ideas are anonymous to everyone, managers included: no author name or id reaches anyone's
  // browser. Your own ideas just say "You".
  const ideas: IdeaRow[] = rows.map(({ votes, ...idea }) => ({
    ...idea,
    userId: idea.userId === user.id ? idea.userId : '',
    voteTotal: (votes ?? []).reduce((sum, v) => sum + (v.vote || 0), 0),
    userVote: ((votes ?? []).find(v => v.userId === user.id)?.vote ?? null) as 1 | -1 | null,
    authorName: idea.userId === user.id ? 'You' : null,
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
        <div className="stagger-in px-4 pb-10 lg:px-8">
          <IdeasScreen ideas={ideas} />
        </div>
      </div>
    </div>
  )
}
