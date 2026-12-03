import type { CabinType, Tier } from "@/contracts";
import { type Rates, type Suite, seededRates, suites, type TierId, tiers as missionTiers } from "./mission";

/**
 * How the API's catalogue is laid over the seeded mission model. Pure, so the
 * planner and /reserve price the same way whether the API answered or not.
 */

/** The ids a reservation is made with; null until the API has answered. */
export type CatalogIds = {
  /** By tier slug. A tier the API didn't list is missing, and can't be booked. */
  readonly tierIds: Readonly<Partial<Record<TierId, string>>>;
  readonly cabinIds: Readonly<Record<Suite["cabinSlug"], string>>;
  /** Most guests each suite takes. */
  readonly maxGuests: Readonly<Record<Suite["cabinSlug"], number>>;
};

/** Seeded rates with whatever the API returned laid over them. */
export function toRates(tiers: readonly Tier[] | null, cabins: readonly CabinType[] | null): Rates {
  const perGuest = { ...seededRates.tierPerGuestUsd };
  for (const { id } of missionTiers) {
    const tier = tiers?.find((candidate) => candidate.slug === id);
    if (tier) perGuest[id] = tier.priceFromUsd;
  }
  const supplement = { ...seededRates.suiteSupplementUsd };
  for (const suite of suites) {
    const cabin = cabins?.find((candidate) => candidate.slug === suite.cabinSlug);
    if (cabin) supplement[suite.cabinSlug] = cabin.priceModifierUsd;
  }
  return { tierPerGuestUsd: perGuest, suiteSupplementUsd: supplement };
}

/** Ids for the tiers and the three suites, if the API listed the suites and at least one tier. */
export function toIds(tiers: readonly Tier[] | null, cabins: readonly CabinType[] | null): CatalogIds | null {
  const tierIds: Partial<Record<TierId, string>> = {};
  for (const { id } of missionTiers) {
    const tier = tiers?.find((candidate) => candidate.slug === id);
    if (tier) tierIds[id] = tier.id;
  }
  const matched = suites.map((suite) => cabins?.find((cabin) => cabin.slug === suite.cabinSlug));
  if (Object.keys(tierIds).length === 0 || matched.some((cabin) => !cabin)) return null;
  const found = matched.filter((cabin): cabin is CabinType => cabin !== undefined);
  const bySlug = <T,>(pick: (cabin: CabinType) => T) =>
    Object.fromEntries(found.map((cabin) => [cabin.slug, pick(cabin)])) as Record<Suite["cabinSlug"], T>;
  return { tierIds, cabinIds: bySlug((cabin) => cabin.id), maxGuests: bySlug((cabin) => cabin.maxGuests) };
}
