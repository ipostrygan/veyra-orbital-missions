"use client";

import { useSyncExternalStore } from "react";
import { getIntroPhase, type IntroPhase, subscribeIntroPhase } from "@/lib/intro/store";

const getServerSnapshot = (): IntroPhase => "pending";

export function useIntroPhase(): IntroPhase {
  return useSyncExternalStore(subscribeIntroPhase, getIntroPhase, getServerSnapshot);
}
