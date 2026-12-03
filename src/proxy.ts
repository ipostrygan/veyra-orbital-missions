import { type NextRequest, NextResponse } from "next/server"

/**
 * CORS for /api. The site calls the API same-origin; this lets the origins in
 * ALLOWED_ORIGINS (comma-separated, e.g. a preview deploy or a separate
 * frontend) call it from the browser too. Other origins get no CORS headers,
 * so browsers block them. Server-to-server calls are unaffected.
 */

const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean),
)

const corsHeaders = {
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key",
  "Access-Control-Expose-Headers":
    "Location, Retry-After, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, Idempotent-Replayed",
  "Access-Control-Max-Age": "600",
}

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin")
  const allowed = origin !== null && allowedOrigins.has(origin)

  if (request.method === "OPTIONS") {
    const headers = new Headers({ Vary: "Origin" })
    if (allowed) {
      headers.set("Access-Control-Allow-Origin", origin)
      for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value)
    }
    return new NextResponse(null, { status: 204, headers })
  }

  const response = NextResponse.next()
  response.headers.append("Vary", "Origin")
  if (allowed) {
    response.headers.set("Access-Control-Allow-Origin", origin)
    response.headers.set("Access-Control-Expose-Headers", corsHeaders["Access-Control-Expose-Headers"])
  }
  return response
}

export const config = {
  matcher: "/api/:path*",
}
