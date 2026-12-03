import { z } from "zod"
import { cabinTypeSchema, dataEnvelope, departureSchema, tierSchema } from "./catalog"

/** Guests must be adults on the day they book. */
export const MIN_GUEST_AGE = 18
export const MAX_GUESTS_PER_RESERVATION = 4

/** `VO-31-7KQ2`: launch year, then four characters without look-alikes (no I, O, 0, 1). */
export const REFERENCE_PATTERN = /^VO-\d{2}-[A-HJ-NP-Z2-9]{4}$/

export const IDEMPOTENCY_HEADER = "Idempotency-Key"

export const referenceSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(REFERENCE_PATTERN, { error: "References look like VO-31-7KQ2." })

export const idempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9_:-]{16,128}$/, { error: "Send a unique key of 16–128 characters, e.g. a UUID." })

function ageOn(dateOfBirth: string, on: Date): number {
  const dob = new Date(`${dateOfBirth}T00:00:00Z`)
  const age = on.getUTCFullYear() - dob.getUTCFullYear()
  const birthdayPassed =
    on.getUTCMonth() > dob.getUTCMonth() ||
    (on.getUTCMonth() === dob.getUTCMonth() && on.getUTCDate() >= dob.getUTCDate())
  return birthdayPassed ? age : age - 1
}

const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(max, { error: tooLong })
    .nullish()
    .transform((value) => (value ? value : null))

/**
 * One schema per field, so a form can validate a single field (on blur) or
 * a single step with exactly the rules the API applies to the whole body.
 */
export const reservationFields = {
  departureId: z.uuid({ error: "Choose a departure." }),
  cabinTypeId: z.uuid({ error: "Choose a cabin." }),
  tierId: z.uuid({ error: "Choose a tier." }),
  guests: z
    .int({ error: "Enter the number of guests." })
    .min(1, { error: "At least one guest travels." })
    .max(MAX_GUESTS_PER_RESERVATION, {
      error: `Up to ${MAX_GUESTS_PER_RESERVATION} guests per reservation.`,
    }),
  fullName: z
    .string({ error: "Enter your full name." })
    .trim()
    .min(2, { error: "Enter your full name." })
    .max(120, { error: "Keep your name under 120 characters." }),
  email: z
    .string({ error: "Enter your email address." })
    .trim()
    .toLowerCase()
    .max(254, { error: "That email address is too long." })
    .pipe(z.email({ error: "Enter a valid email address." })),
  phone: z
    .string({ error: "Enter your phone number." })
    .transform((value) => value.replace(/[\s().-]/g, ""))
    .pipe(
      z.string().regex(/^\+[1-9]\d{6,14}$/, {
        error: "Use the international format, e.g. +44 20 7946 0958.",
      }),
    ),
  dateOfBirth: z.iso
    .date({ error: "Enter your date of birth as YYYY-MM-DD." })
    .refine((value) => ageOn(value, new Date()) >= MIN_GUEST_AGE, {
      error: `Guests must be ${MIN_GUEST_AGE} or older.`,
    })
    .refine((value) => ageOn(value, new Date()) <= 110, {
      error: "Check your date of birth.",
    }),
  nationality: z
    .string({ error: "Choose your nationality." })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, { error: "Use a two-letter country code, e.g. GB." }),
  /** Every guest is fit to fly and will complete the medical screening. */
  medicalDeclaration: z.literal(true, { error: "Confirm the medical declaration to continue." }),
  acceptTerms: z.literal(true, { error: "Accept the terms of carriage to continue." }),
  requests: optionalText(1000, "Keep requests under 1,000 characters."),
} as const

export const reservationInputSchema = z.object(reservationFields)
/** What a form sends. */
export type ReservationInput = z.input<typeof reservationInputSchema>
/** What the server works with after parsing and normalising. */
export type ReservationPayload = z.output<typeof reservationInputSchema>

export const reservationStatuses = ["pending", "confirmed", "cancelled"] as const
export const reservationStatusSchema = z.enum(reservationStatuses)
export type ReservationStatus = z.infer<typeof reservationStatusSchema>

/**
 * The public view of a reservation. A reference alone is enough to look one up,
 * so phone, date of birth, nationality and requests never leave the server,
 * and the email comes back masked.
 */
export const reservationSchema = z.object({
  reference: z.string().regex(REFERENCE_PATTERN),
  status: reservationStatusSchema,
  guests: z.int().positive(),
  /** `null` while a price-on-request tier is being quoted. */
  totalPriceUsd: z.int().nonnegative().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  leadGuest: z.object({
    fullName: z.string(),
    emailMasked: z.string(),
  }),
  departure: departureSchema.pick({
    id: true,
    code: true,
    launchDate: true,
    returnDate: true,
    launchSite: true,
  }),
  cabin: cabinTypeSchema.pick({ id: true, slug: true, name: true }),
  tier: tierSchema.pick({ id: true, slug: true, name: true, nights: true }),
})
export type Reservation = z.infer<typeof reservationSchema>

export const reservationEnvelopeSchema = dataEnvelope(reservationSchema)
