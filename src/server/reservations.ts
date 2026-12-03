import "server-only"
import { createHash } from "node:crypto"
import { z } from "zod"
import { type Reservation, type ReservationPayload, reservationSchema } from "@/contracts"
import { formatCount } from "@/lib/format"
import { ApiError } from "./http"
import { db, unwrap } from "./supabase"

/** What `create_reservation` (see supabase/migrations) returns. */
const outcomeSchema = z.discriminatedUnion("outcome", [
  z.object({ outcome: z.literal("created"), reference: z.string() }),
  z.object({ outcome: z.literal("replayed"), reference: z.string() }),
  z.object({ outcome: z.literal("invalid"), fields: z.record(z.string(), z.string()) }),
  z.object({ outcome: z.literal("sold_out") }),
  z.object({ outcome: z.literal("insufficient_seats"), seats_remaining: z.int() }),
  z.object({ outcome: z.literal("departure_closed") }),
  z.object({ outcome: z.literal("key_reused") }),
])

/** A fingerprint of the parsed payload, so a reused key with a different body is caught. */
function requestHash(payload: ReservationPayload): string {
  const canonical = JSON.stringify(payload, Object.keys(payload).sort())
  return createHash("sha256").update(canonical).digest("hex")
}

/**
 * Books seats. Locking, the seat count, idempotency and pricing all run inside
 * one Postgres transaction (`create_reservation`), because supabase-js can't
 * hold a transaction open across calls.
 */
export async function createReservation(
  payload: ReservationPayload,
  idempotencyKey: string,
): Promise<{ reservation: Reservation, replayed: boolean }> {
  const data = unwrap(
    await db().rpc("create_reservation", {
      p_departure_id: payload.departureId,
      p_cabin_type_id: payload.cabinTypeId,
      p_tier_id: payload.tierId,
      p_guests: payload.guests,
      p_full_name: payload.fullName,
      p_email: payload.email,
      p_phone: payload.phone,
      p_date_of_birth: payload.dateOfBirth,
      p_nationality: payload.nationality,
      p_requests: payload.requests,
      p_idempotency_key: idempotencyKey,
      p_request_hash: requestHash(payload),
    }),
    "create_reservation",
  )
  const result = outcomeSchema.parse(data)

  switch (result.outcome) {
    case "created":
    case "replayed": {
      const reservation = await findReservation(result.reference)
      if (!reservation) throw new Error(`Reservation ${result.reference} vanished after insert`)
      return { reservation, replayed: result.outcome === "replayed" }
    }
    case "invalid":
      throw new ApiError(422, "VALIDATION_FAILED", "Some details need another look.", result.fields)
    case "sold_out":
      throw new ApiError(409, "SOLD_OUT", "This departure is sold out. Choose another date.")
    case "insufficient_seats": {
      const seats = result.seats_remaining
      const message = `Only ${formatCount(seats, "seat remains", "seats remain")} on this departure.`
      throw new ApiError(409, "INSUFFICIENT_SEATS", message, { guests: message })
    }
    case "departure_closed":
      throw new ApiError(409, "DEPARTURE_CLOSED", "This departure is no longer taking reservations.")
    case "key_reused":
      throw new ApiError(
        422,
        "IDEMPOTENCY_KEY_REUSED",
        "This Idempotency-Key was already used for a different reservation. Send a new key.",
      )
  }
}

/** `ines@example.com` → `i•••@example.com` */
function maskEmail(email: string): string {
  const at = email.lastIndexOf("@")
  if (at < 1) return "•••"
  return `${email[0]}•••${email.slice(at)}`
}

const reservationRow = z
  .object({
    reference: z.string(),
    status: z.string(),
    guests: z.number(),
    total_price_usd: z.number().nullable(),
    created_at: z.string(),
    full_name: z.string(),
    email: z.string(),
    departure: z.object({
      id: z.string(),
      code: z.string(),
      launch_date: z.string(),
      return_date: z.string(),
      launch_site: z.string(),
    }),
    cabin: z.object({ id: z.string(), slug: z.string(), name: z.string() }),
    tier: z.object({ id: z.string(), slug: z.string(), name: z.string(), nights: z.number() }),
  })
  .transform((row) => ({
    reference: row.reference,
    status: row.status,
    guests: row.guests,
    totalPriceUsd: row.total_price_usd,
    createdAt: row.created_at,
    leadGuest: { fullName: row.full_name, emailMasked: maskEmail(row.email) },
    departure: {
      id: row.departure.id,
      code: row.departure.code,
      launchDate: row.departure.launch_date,
      returnDate: row.departure.return_date,
      launchSite: row.departure.launch_site,
    },
    cabin: row.cabin,
    tier: row.tier,
  }))
  .pipe(reservationSchema)

export async function findReservation(reference: string): Promise<Reservation | null> {
  const data = unwrap(
    await db()
      .from("reservations")
      .select(
        `reference, status, guests, total_price_usd, created_at, full_name, email,
         departure:departures (id, code, launch_date, return_date, launch_site),
         cabin:cabin_types (id, slug, name),
         tier:tiers (id, slug, name, nights)`,
      )
      .eq("reference", reference)
      .maybeSingle(),
    "findReservation",
  )
  return data === null ? null : reservationRow.parse(data)
}
