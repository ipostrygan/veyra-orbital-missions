import { referenceSchema } from "@/contracts"
import { ApiError, route } from "@/server/http"
import { enforceRateLimit, rateLimits } from "@/server/rate-limit"
import { findReservation } from "@/server/reservations"

type Context = { params: Promise<{ reference: string }> }

/** GET /api/reservations/:reference: the public view (no phone, birth date or full email). */
export const GET = route(async (request: Request, { params }: Context) => {
  const headers = await enforceRateLimit(request, rateLimits.lookupReservation)

  const parsed = referenceSchema.safeParse((await params).reference)
  if (!parsed.success) {
    throw new ApiError(422, "VALIDATION_FAILED", "That doesn't look like a reference.", {
      reference: parsed.error.issues[0]?.message ?? "Invalid reference.",
    })
  }

  const reservation = await findReservation(parsed.data)
  if (!reservation) {
    throw new ApiError(404, "NOT_FOUND", `No reservation found for ${parsed.data}.`, undefined, headers)
  }

  headers.set("Cache-Control", "private, no-store")
  return Response.json({ data: reservation }, { headers })
})
