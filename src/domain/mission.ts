import { z } from "zod"
import type { Departure } from "@/contracts"

/**
 * The mission a visitor plans in one sentence: four choices, each a slot.
 * The same model fills the sentence, prices it, serialises it into the
 * /reserve query string and parses it back there.
 */

export const suites = [
  { id: "dome", phrase: "a dome suite", name: "Dome suite", cabinSlug: "cupola-residence", facing: "Nadir" },
  { id: "window", phrase: "a window suite", name: "Window suite", cabinSlug: "horizon-suite", facing: "Horizon" },
  { id: "deck", phrase: "the top deck", name: "Top deck", cabinSlug: "zenith-room", facing: "Zenith" },
] as const

export const parties = [
  { id: "1", phrase: "one", guests: 1 },
  { id: "2", phrase: "two", guests: 2 },
] as const

/** Launch windows, as half-open UTC ranges [from, to). */
export const seasons = [
  { id: "spring-2031", phrase: "spring 2031", from: "2031-03-01", to: "2031-06-01", window: "Mar – May 2031" },
  { id: "autumn-2031", phrase: "autumn 2031", from: "2031-09-01", to: "2031-12-01", window: "Sep – Nov 2031" },
  { id: "2032", phrase: "2032", from: "2032-01-01", to: "2033-01-01", window: "Jan – Dec 2032" },
] as const

/**
 * Experiences are arranged by the concierge on top of the stay, so they
 * are priced here, not by the reservations API, and travel to /reserve
 * as a request.
 */
export const experiences = [
  { id: "spacewalk", phrase: "a spacewalk", name: "Spacewalk", priceUsd: 1_200_000, perGuest: true },
  { id: "sunrise", phrase: "a sunrise ritual", name: "Sunrise ritual", priceUsd: 0, perGuest: false },
  { id: "silence", phrase: "total silence", name: "Total silence", priceUsd: 350_000, perGuest: false },
] as const

/**
 * The packaged missions. A tier sets the stay's length and price per guest,
 * and may include a suite and an experience, which then cost nothing extra
 * (the database waives the included cabin's supplement the same way).
 */
export const tiers = [
  { id: "orbit", name: "Orbit", nights: 7, suite: null, experience: null },
  { id: "apogee", name: "Apogee", nights: 7, suite: "window", experience: "spacewalk" },
  { id: "zenith", name: "Zenith", nights: 10, suite: "deck", experience: null },
] as const satisfies readonly {
  readonly id: string
  readonly name: string
  readonly nights: number
  readonly suite: (typeof suites)[number]["id"] | null
  readonly experience: (typeof experiences)[number]["id"] | null
}[]

export type Tier = (typeof tiers)[number]
export type Suite = (typeof suites)[number]
export type Party = (typeof parties)[number]
export type Season = (typeof seasons)[number]
export type Experience = (typeof experiences)[number]

export type TierId = Tier["id"]
export type SuiteId = Suite["id"]
export type PartyId = Party["id"]
export type SeasonId = Season["id"]
export type ExperienceId = Experience["id"]

export type Mission = {
  readonly tier: TierId
  readonly suite: SuiteId
  readonly party: PartyId
  readonly season: SeasonId
  readonly experience: ExperienceId
}

export type Slot = keyof Mission

export const defaultMission: Mission = {
  tier: "orbit",
  suite: "dome",
  party: "2",
  season: "autumn-2031",
  experience: "sunrise",
}

const ids = <T extends readonly { readonly id: string }[]>(options: T) =>
  options.map((option) => option.id) as [T[number]["id"], ...T[number]["id"][]]

/** A value that isn't one of the options falls back to the default, so a stale link still opens. */
const missionSchema = z.object({
  tier: z.enum(ids(tiers)).catch(defaultMission.tier),
  suite: z.enum(ids(suites)).catch(defaultMission.suite),
  party: z.enum(ids(parties)).catch(defaultMission.party),
  season: z.enum(ids(seasons)).catch(defaultMission.season),
  experience: z.enum(ids(experiences)).catch(defaultMission.experience),
})

/** What a mission is read from: `URLSearchParams`, or Next's read-only version from `useSearchParams`. */
export type SearchParamsLike = { get(name: string): string | null, has(name: string): boolean }

/** The query keys a mission is written to: one per slot. */
export const missionSlots: readonly Slot[] = missionSchema.keyof().options

/** Whether a URL names any part of a mission (a link from the planner or a mission card). */
export const namesMission = (params: SearchParamsLike): boolean => missionSlots.some((slot) => params.has(slot))

/**
 * Reads a mission from /reserve?tier=…&suite=…&party=…&season=…&experience=…
 * A tier fills in the suite and experience it includes unless the link names them.
 */
export function parseMission(params: SearchParamsLike): Mission {
  const tier = tierOf({ tier: missionSchema.shape.tier.parse(params.get("tier") ?? undefined) })
  return missionSchema.parse({
    tier: tier.id,
    suite: params.get("suite") ?? tier.suite ?? undefined,
    party: params.get("party") ?? undefined,
    season: params.get("season") ?? undefined,
    experience: params.get("experience") ?? tier.experience ?? undefined,
  })
}

/**
 * The mission with one slot changed; an id that isn't an option of that slot
 * changes nothing. Choosing a tier also chooses what it includes.
 */
export function withChoice(mission: Mission, slot: Slot, id: string): Mission {
  const next = missionSchema.parse({ ...mission, [slot]: id })
  if (next[slot] !== id) return mission
  if (slot !== "tier") return next
  const tier = tierOf(next)
  return { ...next, suite: tier.suite ?? next.suite, experience: tier.experience ?? next.experience }
}

/** The query string /reserve reads back with `parseMission`. Same keys as the planner's form fields. */
export function missionQuery(mission: Mission): string {
  return new URLSearchParams(mission).toString()
}

const find = <T extends { readonly id: string }>(options: readonly T[], id: string): T => {
  const option = options.find((candidate) => candidate.id === id)
  if (!option) throw new Error(`Unknown option "${id}"`)
  return option
}

export const tierOf = (mission: Pick<Mission, "tier">): Tier => find(tiers, mission.tier)
export const suiteOf = (mission: Mission): Suite => find(suites, mission.suite)
export const partyOf = (mission: Mission): Party => find(parties, mission.party)
export const seasonOf = (mission: Mission): Season => find(seasons, mission.season)
export const experienceOf = (mission: Mission): Experience => find(experiences, mission.experience)

/** "Orbit: dome suite for two, autumn 2031, with a sunrise ritual." */
export function describeMission(mission: Mission): string {
  return `${tierOf(mission).name}: ${suiteOf(mission).name.toLowerCase()} for ${partyOf(mission).phrase}, ${seasonOf(mission).phrase}, with ${experienceOf(mission).phrase}.`
}

/* ------------------------------------------------------------------ */
/* Price                                                               */
/* ------------------------------------------------------------------ */

/** The figures a quote needs. The API owns them; `seededRates` mirrors supabase/seed.sql. */
export type Rates = {
  /** Each tier's stay, per guest. Null: priced on request. */
  readonly tierPerGuestUsd: Readonly<Record<TierId, number | null>>
  /** Cabin supplement, once per reservation, by cabin slug. */
  readonly suiteSupplementUsd: Readonly<Record<Suite["cabinSlug"], number>>
}

export const seededRates: Rates = {
  tierPerGuestUsd: { orbit: 2_400_000, apogee: 4_900_000, zenith: null },
  suiteSupplementUsd: {
    "cupola-residence": 2_400_000,
    "horizon-suite": 1_100_000,
    "zenith-room": 250_000,
  },
}

export type Quote = {
  readonly guests: number
  readonly nights: number
  /** Null when the tier is priced on request, and then so is the total. */
  readonly stayUsd: number | null
  /** Zero when the tier includes the suite. */
  readonly suiteUsd: number
  /** Zero when the tier includes the experience, or it is free. */
  readonly experienceUsd: number
  readonly totalUsd: number | null
}

/**
 * Stay and suite are what the reservations API will charge (tier price per
 * guest, plus the cabin supplement unless the tier includes that cabin);
 * the experience is added on top unless the tier includes it.
 */
export function quoteMission(mission: Mission, rates: Rates): Quote {
  const { guests } = partyOf(mission)
  const tier = tierOf(mission)
  const experience = experienceOf(mission)
  const perGuest = rates.tierPerGuestUsd[tier.id]
  const stayUsd = perGuest === null ? null : perGuest * guests
  const suiteUsd = tier.suite === mission.suite ? 0 : rates.suiteSupplementUsd[suiteOf(mission).cabinSlug]
  const experienceUsd =
    tier.experience === mission.experience ? 0 : experience.perGuest ? experience.priceUsd * guests : experience.priceUsd
  const totalUsd = stayUsd === null ? null : stayUsd + suiteUsd + experienceUsd
  return { guests, nights: tier.nights, stayUsd, suiteUsd, experienceUsd, totalUsd }
}

/* ------------------------------------------------------------------ */
/* Departures                                                          */
/* ------------------------------------------------------------------ */

/** Whether a launch time falls in the season's window: from its first day, up to (not including) `to`, in UTC. */
export function inSeason(season: Season, launchDate: string): boolean {
  const launch = Date.parse(launchDate)
  return launch >= Date.parse(`${season.from}T00:00:00Z`) && launch < Date.parse(`${season.to}T00:00:00Z`)
}

/** The launch window a flight falls in, if any. */
export const seasonOfLaunch = (launchDate: string): Season | undefined =>
  seasons.find((season) => inSeason(season, launchDate))

/** The season's departures, earliest first. */
export const departuresIn = (season: Season, departures: readonly Departure[]): Departure[] =>
  departures
    .filter((departure) => inSeason(season, departure.launchDate))
    .sort((a, b) => Date.parse(a.launchDate) - Date.parse(b.launchDate))

/** The listed departure with this id, if there is one. */
export const findDeparture = (
  departures: readonly Departure[] | null,
  id: string | null,
): Departure | undefined => (id === null ? undefined : departures?.find((departure) => departure.id === id))

/** Whether a departure can still take the whole party; with no party given, anyone at all. */
export const canBoard = (departure: Departure, guests = 1): boolean =>
  departure.status === "open" && departure.seatsRemaining >= guests
