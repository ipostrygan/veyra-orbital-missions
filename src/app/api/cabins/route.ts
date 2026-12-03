import { connection } from "next/server"
import { listCabinTypes } from "@/server/catalog"
import { route } from "@/server/http"

/** GET /api/cabins */
export const GET = route(async () => {
  // Request time, not build time: the build must not need database access.
  await connection()
  return Response.json(
    { data: await listCabinTypes() },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  )
})
