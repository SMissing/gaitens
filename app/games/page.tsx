import Link from 'next/link'
import { Play, Trophy } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { getLearnStats, getTrainingModules } from '@/lib/v2/training-data'
import { LearnLayout } from '@/components/v2/learn/LearnLayout'
import { IconTile, Surface } from '@/components/v2/ui/primitives'

const GAMES = [
  { key: 'brick', name: 'Brick Breaker', href: '/games/brick-breaker', table: 'brick_breaker_high_scores', unit: '', gradient: 'linear-gradient(135deg, #0A0A0A 0%, #00AEEF 100%)' },
  { key: 'stacker', name: 'Stacker', href: '/games/stacker', table: 'stacker_high_scores', unit: ' floors', gradient: 'linear-gradient(135deg, #8A5A00 0%, #FFB547 100%)' },
  { key: 'firemon', name: 'Firemon', href: '/games/firemon', table: null, unit: '', gradient: 'linear-gradient(135deg, #5A1414 0%, #FF5A5A 100%)' },
] as const

type ScoreRow = { userId: string; highScore: number; updatedAt: string; users: { name: string } | { name: string }[] | null }

/** Figma: Learn · Play (63:770). */
export default async function GamesPage() {
  const user = await requireAuth()
  const supabase = createServerClient()
  const modules = await getTrainingModules(user)
  const [{ xp, streak }, ...scores] = await Promise.all([
    getLearnStats(user, modules),
    ...GAMES.map(g =>
      g.table
        ? supabase.from(g.table).select('userId, highScore, updatedAt, users(name)').order('highScore', { ascending: false }).limit(50)
        : Promise.resolve({ data: [] as ScoreRow[] })
    ),
  ])

  const fmt = new Intl.NumberFormat('en-GB')
  const weekAgo = Date.now() - 7 * 86_400_000
  const lists = GAMES.map((_, i) => ((scores[i] as { data: ScoreRow[] | null }).data ?? []) as ScoreRow[])

  const rows = GAMES.map((g, i) => {
    const mine = lists[i].find(s => s.userId === user.id)
    return { ...g, best: mine ? `Your best ${fmt.format(mine.highScore)}${g.unit}` : g.table ? 'Not played yet' : 'Have a go' }
  })

  // Lists are sorted by score, so the first row updated this week is the week's best.
  // Stacker leads (its scores read well as floors), then Brick Breaker.
  const topLine = [1, 0]
    .map(i => {
      const row = lists[i].find(s => Date.parse(s.updatedAt) >= weekAgo)
      if (!row) return null
      const u = Array.isArray(row.users) ? row.users[0] : row.users
      return { name: u?.name.split(' ')[0] ?? 'Someone', game: GAMES[i].name, score: `${fmt.format(row.highScore)}${GAMES[i].unit}` }
    })
    .find(Boolean)

  return (
    <LearnLayout streak={streak} xp={xp}>
      <div className="flex flex-col gap-2.5">
        {topLine && (
          <Surface className="mb-2 flex items-center gap-3 rounded-2xl p-3">
            <IconTile className="bg-gl-amber/[0.16] text-gl-amber">
              <Trophy />
            </IconTile>
            <span className="flex min-w-0 flex-col">
              <span className="text-[13px] text-gl-muted">Top score this week</span>
              <span className="truncate text-[15px] font-semibold text-gl-fg">{`${topLine.name}, ${topLine.game}, ${topLine.score}`}</span>
            </span>
          </Surface>
        )}
        {rows.map(g => (
          <Link key={g.key} href={g.href} className="group block">
            <Surface className="flex items-center gap-4 p-3 transition-colors group-hover:border-white/15">
              <span
                className="flex size-[72px] shrink-0 items-end rounded-[14px] p-2 font-display text-3xl font-black text-white"
                style={{ backgroundImage: g.gradient }}
              >
                {g.name[0]}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-display text-lg font-black uppercase text-gl-fg">{g.name}</span>
                <span className="truncate text-[13px] text-gl-muted">{g.best}</span>
              </span>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gl-raised text-gl-fg">
                <Play className="size-5" />
              </span>
            </Surface>
          </Link>
        ))}
      </div>
    </LearnLayout>
  )
}
