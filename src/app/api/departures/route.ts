import { connection } from "next/server"
import { listDepartures } from "@/server/catalog"
import { route } from "@/server/http"

/** GET /api/departures: upcoming flights with live `seatsRemaining`. */
export const GET = route(async () => {
  await connection()
  return Response.json(
    { data: await listDepartures() },
    { headers: { "Cache-Control": "no-store" } },
  )
})
