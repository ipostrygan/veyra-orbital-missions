import { z } from "zod"

const slug = z.string().regex(/^[a-z0-9-]+$/)
const isoDateTime = z.iso.datetime({ offset: true })

/** Single resources come back as `{ data: {...} }`, lists as `{ data: [...] }`. */
export const dataEnvelope = <T extends z.ZodType>(schema: T) => z.object({ data: schema })

export const tierSchema = z.object({
  id: z.uuid(),
  slug,
  name: z.string(),
  nights: z.int().positive(),
  /** Price per guest. `null` means the tier is priced on request. */
  priceFromUsd: z.int().positive().nullable(),
  features: z.array(z.string()),
})
export type Tier = z.infer<typeof tierSchema>

export const cabinViews = ["nadir", "horizon", "zenith", "panoramic"] as const
export const cabinViewSchema = z.enum(cabinViews)
export type CabinView = z.infer<typeof cabinViewSchema>

export const cabinTypeSchema = z.object({
  id: z.uuid(),
  slug,
  name: z.string(),
  sizeM2: z.number().positive(),
  view: cabinViewSchema,
  maxGuests: z.int().positive(),
  /** Added once per reservation, on top of the tier price per guest. */
  priceModifierUsd: z.int().nonnegative(),
})
export type CabinType = z.infer<typeof cabinTypeSchema>

export const departureStatuses = ["open", "sold_out", "closed"] as const
export const departureStatusSchema = z.enum(departureStatuses)
export type DepartureStatus = z.infer<typeof departureStatusSchema>

export const departureSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  launchDate: isoDateTime,
  returnDate: isoDateTime,
  launchSite: z.string(),
  totalSeats: z.int().positive(),
  seatsRemaining: z.int().nonnegative(),
  status: departureStatusSchema,
})
export type Departure = z.infer<typeof departureSchema>

export const tierListSchema = dataEnvelope(z.array(tierSchema))
export const cabinTypeListSchema = dataEnvelope(z.array(cabinTypeSchema))
export const departureListSchema = dataEnvelope(z.array(departureSchema))
