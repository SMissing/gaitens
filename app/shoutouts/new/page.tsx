import { requireAuth } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { ShoutoutForm, type Teammate } from '@/components/v2/quick/ShoutoutForm'

/** Figma: Quick actions · Shout-out (66:792). */
export default async function NewShoutoutPage() {
  const user = await requireAuth()
  const { data } = await createServerClient()
    .from('users')
    .select('id, name, role, site')
    .eq('active', true)
    .neq('id', user.id)
    .order('name')

  return (
    <ManageFrame
      title="Shout-out"
      closeHref="/shoutouts"
      kicker="Quick actions"
      accent="rgb(var(--rgb-bassment-orchid))"
      subtitle="Say thanks in front of everyone. It shows on Home."
    >
      <ShoutoutForm team={(data ?? []) as Teammate[]} />
    </ManageFrame>
  )
}
