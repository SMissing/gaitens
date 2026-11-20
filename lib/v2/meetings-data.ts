import { createAdminClient } from '@/lib/db'

export interface TeamMeeting {
  id: string
  title: string
  startsAt: string
  durationMinutes: number | null
  location: string | null
  agenda: string[]
  minutes: string | null
  minutesAt: string | null
  createdBy: string | null
  attendees: { userId: string; name: string; attended: boolean | null }[]
}

/** Team meetings with attendee names (service role; tables have no RLS policies). */
export async function getTeamMeetings(filter: { id?: string; forUser?: string; from?: string } = {}): Promise<TeamMeeting[]> {
  const supabase = createAdminClient()
  let ids: string[] | null = null
  if (filter.forUser) {
    const { data } = await supabase.from('team_meeting_attendees').select('meetingId').eq('userId', filter.forUser)
    ids = (data ?? []).map(r => r.meetingId)
    if (ids.length === 0) return []
  }

  let query = supabase.from('team_meetings').select('*').order('startsAt', { ascending: false })
  if (filter.id) query = query.eq('id', filter.id)
  if (ids) query = query.in('id', ids)
  if (filter.from) query = query.gte('startsAt', filter.from)
  const { data: meetings, error } = await query
  if (error) {
    console.error('Error fetching team meetings:', error)
    return []
  }
  if (!meetings?.length) return []

  const { data: att } = await supabase
    .from('team_meeting_attendees')
    .select('meetingId, userId, attended')
    .in('meetingId', meetings.map(m => m.id))
  const userIds = Array.from(new Set((att ?? []).map(a => a.userId)))
  const { data: users } = userIds.length
    ? await supabase.from('users').select('id, name').in('id', userIds)
    : { data: [] as { id: string; name: string }[] }
  const nameById = new Map((users ?? []).map(u => [u.id, u.name]))

  return meetings.map(m => ({
    ...(m as Omit<TeamMeeting, 'attendees'>),
    attendees: (att ?? [])
      .filter(a => a.meetingId === m.id)
      .map(a => ({ userId: a.userId, name: nameById.get(a.userId) ?? 'Someone', attended: a.attended }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }))
}
