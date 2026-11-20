import { z } from 'zod'

/** Body for adding or editing a weekly maintenance job (scripts/81). */
export const weeklyJobSchema = z.object({
  title: z.string().trim().min(1, 'Say what the job is').max(200),
  venue: z.string().trim().max(50).nullable(),
  weekday: z.number().int().min(1).max(7),
  notes: z.string().trim().max(1000).nullable().optional(),
  active: z.boolean().optional(),
})
