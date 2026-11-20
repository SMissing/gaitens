import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { MeetingForm } from '@/components/v2/manage/MeetingForm'

export default async function NewMeetingPage() {
  await requireManager()
  const { data } = await createServerClient().from('users').select('id, name, site').eq('active', true).order('name')
  return (
    <ManageFrame title="New meeting" closeHref="/manage/meetings">
      <MeetingForm people={data ?? []} />
    </ManageFrame>
  )
}
