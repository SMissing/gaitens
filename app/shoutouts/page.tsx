import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { getShoutouts } from '@/lib/v2/shoutouts-data'
import { HeaderAtmosphere } from '@/components/v2/ui/HeaderAtmosphere'
import { SubPageHeader } from '@/components/v2/ui/SubPageHeader'
import { Surface } from '@/components/v2/ui/primitives'
import { ShoutoutCard } from '@/components/v2/quick/ShoutoutCard'

/** Everyone's shout-outs, newest first. */
export default async function ShoutoutsPage() {
  await requireAuth()
  const shoutouts = await getShoutouts(50)

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <HeaderAtmosphere />
      <div className="relative mx-auto w-full max-w-[720px]">
        <SubPageHeader
          title="Shout-outs"
          backHref="/dashboard"
          backLabel="Back to Home"
          action={
            <Link
              href="/shoutouts/new"
              className="flex items-center gap-1.5 rounded-full bg-gl-raised px-3 py-2 text-[13px] font-semibold text-gl-fg transition-colors hover:bg-white/15"
            >
              <Sparkles className="size-4" />
              Give one
            </Link>
          }
        />
        <div className="stagger-in flex flex-col gap-2.5 px-4 pb-10 lg:px-8">
          {shoutouts.length === 0 ? (
            <Surface className="px-4 py-5 text-[15px] text-gl-muted">No shout-outs yet. Start one off.</Surface>
          ) : (
            shoutouts.map(s => <ShoutoutCard key={s.id} shoutout={s} />)
          )}
        </div>
      </div>
    </div>
  )
}
