import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { z } from "zod"
import {
  type CabinType,
  type Departure,
  type Tier,
  cabinTypeSchema,
  departureSchema,
  tierSchema,
} from "@/contracts"
import { getSupabaseEnv } from "./env"
import { db, unwrap } from "./supabase"

// Database rows are snake_case; each schema maps a row to the camelCase
// contract type, and the `.pipe` re-checks the result against the contract.

const tierRow = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    nights: z.number(),
    price_from_usd: z.number().nullable(),
    features: z.array(z.string()),
  })
  .transform((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    nights: row.nights,
    priceFromUsd: row.price_from_usd,
    features: row.features,
  }))
  .pipe(tierSchema)

const cabinRow = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    size_m2: z.coerce.number(),
    view: z.string(),
    max_guests: z.number(),
    price_modifier_usd: z.number(),
  })
  .transform((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    sizeM2: row.size_m2,
    view: row.view,
    maxGuests: row.max_guests,
    priceModifierUsd: row.price_modifier_usd,
  }))
  .pipe(cabinTypeSchema)

const departureRow = z
  .object({
    id: z.string(),
    code: z.string(),
    launch_date: z.string(),
    return_date: z.string(),
    launch_site: z.string(),
    total_seats: z.number(),
    seats_remaining: z.number(),
    status: z.string(),
  })
  .transform((row) => ({
    id: row.id,
    code: row.code,
    launchDate: row.launch_date,
    returnDate: row.return_date,
    launchSite: row.launch_site,
    totalSeats: row.total_seats,
    seatsRemaining: row.seats_remaining,
    status: row.status,
  }))
  .pipe(departureSchema)

// Errors lose their class crossing a `use cache` boundary, so configuration is
// checked outside it: a missing secret must still answer 503, not 500.

/** Tiers change only when we edit them, so they are cached for hours. */
export async function listTiers(): Promise<Tier[]> {
  getSupabaseEnv()
  return cachedTiers()
}

async function cachedTiers(): Promise<Tier[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("catalog")
  const data = unwrap(
    await db()
      .from("tiers")
      .select("id, slug, name, nights, price_from_usd, features")
      .order("sort_order"),
    "listTiers",
  )
  return z.array(tierRow).parse(data)
}

/** Cabins change only when we edit them, so they are cached for hours. */
export async function listCabinTypes(): Promise<CabinType[]> {
  getSupabaseEnv()
  return cachedCabinTypes()
}

async function cachedCabinTypes(): Promise<CabinType[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("catalog")
  const data = unwrap(
    await db()
      .from("cabin_types")
      .select("id, slug, name, size_m2, view, max_guests, price_modifier_usd")
      .order("sort_order"),
    "listCabinTypes",
  )
  return z.array(cabinRow).parse(data)
}

/** Upcoming departures with live seat counts. Never cached. */
export async function listDepartures(): Promise<Departure[]> {
  const data = unwrap(
    await db()
      .from("departure_availability")
      .select("id, code, launch_date, return_date, launch_site, total_seats, seats_remaining, status")
      .gt("launch_date", new Date().toISOString())
      .order("launch_date"),
    "listDepartures",
  )
  return z.array(departureRow).parse(data)
}
