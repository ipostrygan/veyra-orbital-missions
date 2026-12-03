import type { Tier as ApiTier } from "@/contracts"
import { seededRates, type TierId, tiers } from "@/domain/mission"
import { type MissionStory, missionStories } from "@/domain/missionStories"

/** What a card shows from the API: the stay's length and its price per guest. */
export type MissionFigures = Pick<ApiTier, "nights" | "priceFromUsd">

/** A story with the figures its card shows. */
export type MissionOffer = MissionStory & { readonly figures: MissionFigures }

/**
 * The same figures as `supabase/seed.sql` (via `seededRates` in the mission model). The
 * cards render with these, then take GET /api/tiers once the section is
 * near, so the layout never waits and still reads if the API is down.
 */
export const seededFigures: Readonly<Record<TierId, MissionFigures>> = Object.fromEntries(
  tiers.map((tier) => [tier.id, { nights: tier.nights, priceFromUsd: seededRates.tierPerGuestUsd[tier.id] }]),
) as Record<TierId, MissionFigures>

/** Each story with its figures: live where the API listed the tier, seeded otherwise. */
export function joinMissions(live: readonly ApiTier[] | null): readonly MissionOffer[] {
  return missionStories.map((story) => {
    const tier = live?.find((candidate) => candidate.slug === story.id)
    return { ...story, figures: tier ? { nights: tier.nights, priceFromUsd: tier.priceFromUsd } : seededFigures[story.id] }
  })
}
