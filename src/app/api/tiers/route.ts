import { connection } from "next/server"
import { listTiers } from "@/server/catalog"
import { route } from "@/server/http"

/** GET /api/tiers */
export const GET = route(async () => {
  // Request time, not build time: the build must not need database access.
  await connection()
  return Response.json(
    { data: await listTiers() },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  )
})
