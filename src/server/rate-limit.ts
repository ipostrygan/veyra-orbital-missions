import "server-only"
import { createHash } from "node:crypto"
import { z } from "zod"
import { ApiError, clientIp } from "./http"
import { db, unwrap } from "./supabase"

export type RateLimitRule = {
  readonly name: string
  readonly limit: number
  readonly windowSeconds: number
}

export const rateLimits = {
  /** Generous for a person filling one form, tight for a script. */
  createReservation: { name: "reservations:create", limit: 10, windowSeconds: 600 },
  /** References are short, so lookups are capped to make guessing them slow. */
  lookupReservation: { name: "reservations:lookup", limit: 30, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitRule>

const hitSchema = z.object({
  allowed: z.boolean(),
  remaining: z.int(),
  reset_at: z.string(),
})

/**
 * Counts this request against `rule` for the caller's IP, using a fixed window
 * in Postgres so the limit holds across every serverless instance.
 * Throws a 429 when over the limit; otherwise returns the RateLimit-* headers to send.
 * IPs are hashed before they are stored.
 */
export async function enforceRateLimit(request: Request, rule: RateLimitRule): Promise<Headers> {
  const ipHash = createHash("sha256").update(clientIp(request)).digest("base64url").slice(0, 22)
  const data = unwrap(
    await db()
      .rpc("hit_rate_limit", {
        p_key: `${rule.name}:${ipHash}`,
        p_limit: rule.limit,
        p_window_seconds: rule.windowSeconds,
      })
      .single(),
    "hit_rate_limit",
  )
  const hit = hitSchema.parse(data)
  const resetSeconds = Math.max(0, Math.ceil((Date.parse(hit.reset_at) - Date.now()) / 1000))

  const headers = new Headers({
    "RateLimit-Limit": String(rule.limit),
    "RateLimit-Remaining": String(hit.remaining),
    "RateLimit-Reset": String(resetSeconds),
  })

  if (!hit.allowed) {
    headers.set("Retry-After", String(resetSeconds))
    throw new ApiError(
      429,
      "RATE_LIMITED",
      `Too many requests. Try again in ${resetSeconds} seconds.`,
      undefined,
      headers,
    )
  }
  return headers
}
