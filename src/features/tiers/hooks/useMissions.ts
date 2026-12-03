"use client";

import { useEffect, useMemo, useState } from "react";
import type { Tier } from "@/contracts";
import { getTiers } from "@/lib/api";
import { joinMissions, type MissionOffer } from "../data";

/**
 * The three missions, with figures from GET /api/tiers. Starts from the
 * seeded figures and asks the API only once `enabled` (the section is
 * near). If the request fails, the seeded figures stay.
 */
export function useMissions(enabled: boolean): { readonly missions: readonly MissionOffer[]; readonly live: boolean } {
  const [live, setLive] = useState<readonly Tier[] | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = async () => {
      const result = await getTiers();
      if (cancelled) return;
      if (result.ok) setLive(result.data);
      else console.warn("Missions: showing seeded figures,", result.error.message);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const missions = useMemo(() => joinMissions(live), [live]);
  return { missions, live: live !== null };
}
