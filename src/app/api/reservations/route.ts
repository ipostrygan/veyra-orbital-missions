import { IDEMPOTENCY_HEADER, idempotencyKeySchema, reservationInputSchema } from "@/contracts"
import { ApiError, parseInput, readJson, route } from "@/server/http"
import { enforceRateLimit, rateLimits } from "@/server/rate-limit"
import { createReservation } from "@/server/reservations"

/**
 * POST /api/reservations
 *
 * Needs an `Idempotency-Key` header. A retry with the same key and body returns
 * the original reservation (with `Idempotent-Replayed: true`) instead of booking twice.
 *
 * 201 created · 400 bad JSON or key · 409 sold out / not enough seats / closed
 * 413 too large · 422 field errors or key reused · 429 rate limited
 */
export const POST = route(async (request: Request) => {
  const key = idempotencyKeySchema.safeParse(request.headers.get(IDEMPOTENCY_HEADER))
  if (!key.success) {
    throw new ApiError(
      400,
      "IDEMPOTENCY_KEY_REQUIRED",
      `Send an ${IDEMPOTENCY_HEADER} header: a unique string of 16–128 characters, e.g. a UUID.`,
    )
  }

  const headers = await enforceRateLimit(request, rateLimits.createReservation)
  const payload = parseInput(reservationInputSchema, await readJson(request))
  const { reservation, replayed } = await createReservation(payload, key.data)

  headers.set("Location", `/api/reservations/${reservation.reference}`)
  headers.set("Cache-Control", "no-store")
  if (replayed) headers.set("Idempotent-Replayed", "true")
  return Response.json({ data: reservation }, { status: 201, headers })
})
