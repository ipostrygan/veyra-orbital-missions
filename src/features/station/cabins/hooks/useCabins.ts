"use client";

import { useEffect, useMemo, useState } from "react";
import { getCabinTypes } from "@/lib/api";
import { type Cabin, type CabinSpecs, joinCabins, seededSpecs } from "../data";

export type CabinsSource = "seed" | "live";

/**
 * The featured cabins, with figures from GET /api/cabins. Starts from the
 * seeded figures and asks the API only once `enabled` (the chapter is
 * near), so visitors who never scroll this far never make the request.
 * If the request fails, the seeded figures stay.
 */
export function useCabins(enabled: boolean): { readonly cabins: readonly Cabin[]; readonly source: CabinsSource } {
  const [live, setLive] = useState<readonly CabinSpecs[] | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = async () => {
      const result = await getCabinTypes();
      if (cancelled) return;
      if (result.ok) setLive(result.data);
      else console.warn("Cabins: showing seeded figures,", result.error.message);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const cabins = useMemo(() => joinCabins(live ?? seededSpecs), [live]);
  return { cabins, source: live ? "live" : "seed" };
}
