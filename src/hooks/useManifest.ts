"use client";

import { useCallback, useEffect, useState } from "react";
import type { Departure } from "@/contracts";
import { type CatalogIds, toIds, toRates } from "@/domain/manifest";
import { type Rates, seededRates } from "@/domain/mission";
import { getCabinTypes, getDepartures, getTiers } from "@/lib/api";

type ManifestData = {
  readonly rates: Rates;
  readonly ids: CatalogIds | null;
  /** Null until GET /api/departures answers (or if it fails): seat counts are never guessed. */
  readonly departures: readonly Departure[] | null;
  /** True once any figure on screen came from the API. */
  readonly live: boolean;
};

export type ManifestStatus = "idle" | "loading" | "ready" | "failed";

export type Manifest = ManifestData & {
  /** "failed" when departures could not be fetched: seats are what a booking can't do without. */
  readonly status: ManifestStatus;
  /** Asks the API again, e.g. after a network failure or when a flight sold out under the visitor. */
  readonly reload: () => void;
};

const seeded: ManifestData = { rates: seededRates, ids: null, departures: null, live: false };

/**
 * Live prices, seats and catalogue ids for the planner and /reserve. Starts from the seeded figures
 * and asks the API only once `enabled` (the section is near), so the price
 * is on screen at first paint and still reads if the API is down.
 */
export function useManifest(enabled: boolean): Manifest {
  const [manifest, setManifest] = useState<ManifestData>(seeded);
  // Bumped by `reload`; the effect below refetches on each change.
  const [attempt, setAttempt] = useState(0);
  // The attempt each outcome belongs to: status is derived, never set inside the effect.
  const [settled, setSettled] = useState<{ readonly attempt: number; readonly ok: boolean } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = async () => {
      const [tiers, cabins, departures] = await Promise.all([getTiers(), getCabinTypes(), getDepartures()]);
      if (cancelled) return;
      setSettled({ attempt, ok: departures.ok });
      if (!tiers.ok && !cabins.ok && !departures.ok) {
        console.warn("Manifest: showing seeded prices,", tiers.error.message);
        return;
      }
      setManifest((current) => ({
        rates: toRates(tiers.ok ? tiers.data : null, cabins.ok ? cabins.data : null),
        ids: toIds(tiers.ok ? tiers.data : null, cabins.ok ? cabins.data : null) ?? current.ids,
        // A failed refresh keeps the last seats we had rather than blanking the list.
        departures: departures.ok ? departures.data : current.departures,
        live: true,
      }));
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled, attempt]);

  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  const status: ManifestStatus = !enabled
    ? "idle"
    : settled?.attempt !== attempt
      ? "loading"
      : settled.ok
        ? "ready"
        : "failed";

  return { ...manifest, status, reload };
}
