import { z } from 'zod'
import { CASH_UP_VENUES, DENOM_KEYS, isDateKey, type Venue } from '@/lib/v2/cash-up'

/** What the phone sends when a cash up is submitted or corrected. Money is whole pence. */

const pence = z.number().int().min(0).max(100_000_000)

export const figuresSchema = z.object({
  floatPence: pence,
  counts: z.record(z.enum(DENOM_KEYS), z.number().int().min(0).max(100_000)),
  receipts: z.array(z.object({ amountPence: pence, note: z.string().trim().max(120).nullable().optional() })).max(200),
  payouts: z
    .array(z.object({ amountPence: pence, note: z.string().trim().min(1, 'Say what each cash out was for').max(120) }))
    .max(200),
})

/** A venue's Cash taken and Card taken for a trading day */
export const takingsSchema = z.object({ cashPence: pence, cardPence: pence })

const venueSchema = z.enum(CASH_UP_VENUES as [Venue, ...Venue[]])
const tradingDateSchema = z.string().refine(isDateKey, 'Pick the date')

export const submitSchema = figuresSchema.extend({
  venue: venueSchema,
  tillId: z.string().uuid(),
  tradingDate: tradingDateSchema,
  /** Sent by whoever is first to cash up at this venue on this day */
  takings: takingsSchema.optional(),
  replaceId: z.string().uuid().optional(),
})

/** A manager putting in or correcting a venue's takings */
export const takingsPutSchema = takingsSchema.extend({ venue: venueSchema, tradingDate: tradingDateSchema })

export type SubmitBody = z.infer<typeof submitSchema>
