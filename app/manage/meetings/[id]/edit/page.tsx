import { notFound } from 'next/navigation'
import { requireManager } from '@/lib/auth'
import { createServerClient } from '@/lib/db'
import { getTeamMeetings } from '@/lib/v2/meetings-data'
import { ManageFrame } from '@/components/v2/ui/ManageFrame'
import { MeetingForm } from '@/components/v2/manage/MeetingForm'

export default async function EditMeetingPage({ params }: { params: { id: string } }) {
  await requireManager()
  const [[meeting], { data: people }] = await Promise.all([
    getTeamMeetings({ id: params.id }),
    createServerClient().from('users').select('id, name, site').eq('active', true).order('name'),
  ])
  if (!meeting) notFound()
  return (
    <ManageFrame title="Edit meeting" closeHref={`/meetings/${meeting.id}`}>
      <MeetingForm meeting={meeting} people={people ?? []} />
    </ManageFrame>
  )
}
