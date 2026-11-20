import { z } from 'zod'

const time = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/)
  .nullable()
  .optional()

export const checkpointSchema = z
  .object({
    name: z.string().trim().min(1, 'Give it a name').max(120),
    venue: z.string().trim().max(60).nullable().optional(),
    intervalMinutes: z.number().int().min(5).max(1440),
    activeFrom: time,
    activeTo: time,
  })
  .refine(v => Boolean(v.activeFrom) === Boolean(v.activeTo), {
    message: 'Set both a start and an end time, or neither',
  })
