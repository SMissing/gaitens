import { z } from 'zod'

/** Fields for creating or editing a team meeting (scripts/79). */
export const meetingFields = {
  title: z.string().trim().min(1, 'Give it a title').max(200),
  startsAt: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().min(5).max(720).nullable().optional(),
  location: z.string().trim().max(200).nullable().optional(),
  agenda: z.array(z.string().trim().min(1).max(300)).max(30),
  attendeeIds: z.array(z.string().uuid()).max(100),
}
