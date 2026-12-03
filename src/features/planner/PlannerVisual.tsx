"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useRef, useState } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useInView } from "@/hooks/useInView";
import { useLowEndDevice } from "@/hooks/useLowEndDevice";
import { useNearView } from "@/hooks/useNearView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/cn";
import { describeMission, type Mission, suiteOf } from "@/domain/mission";
import { formatLatLon, landingSite, launchSite } from "./utils/orbit";
import { OrbitChart } from "./OrbitChart";
import { PlannerHud } from "./PlannerHud";
import type { View } from "./scene/views";

const PlannerScene = dynamic(() => import("./scene/PlannerScene"), { ssr: false, loading: () => null });

type PlannerVisualProps = {
  readonly mission: Mission;
  readonly view: View;
  readonly onViewChange: (view: View) => void;
  readonly className?: string;
};

/**
 * The globe beside the sentence. The static chart is server-rendered and
 * stays for reduced motion, low-end devices, or if WebGL fails; otherwise
 * three.js loads as the section comes within a screen, renders only while
 * on screen, and fades in over the chart once its first frame is drawn.
 */
export function PlannerVisual({ mission, view, onViewChange, className }: PlannerVisualProps) {
  const reducedMotion = usePrefersReducedMotion();
  const lowEnd = useLowEndDevice();
  const frame = useRef<HTMLElement>(null);
  const near = useNearView(frame);
  const inView = useInView(frame);
  const [ready, setReady] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);
  const animated = near && !reducedMotion && !lowEnd;
  const live = animated && ready;
  const suite = suiteOf(mission);

  return (
    <figure
      ref={frame}
      className={cn("relative aspect-square w-full overflow-clip bg-bg select-none", className)}
    >
      <figcaption className="sr-only">
        {`The plan on the globe: ${describeMission(mission)} Launch from ${launchSite.name}, ${formatLatLon(launchSite)}; ` +
          `the ${suite.name.toLowerCase()} on the station, 408 km up; landing at ${landingSite.name}, ${formatLatLon(landingSite)}.`}
      </figcaption>

      <OrbitChart
        suite={suite}
        className={cn("transition-opacity duration-1000 ease-out-expo", live && "opacity-0")}
      />
      {animated ? (
        <div className={cn("absolute inset-0 transition-opacity duration-1000 ease-out-expo", !ready && "opacity-0")}>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <PlannerScene suite={mission.suite} view={view} active={inView} onReady={handleReady} />
            </Suspense>
          </ErrorBoundary>
        </div>
      ) : null}

      <PlannerHud live={live} view={view} onViewChange={onViewChange} />
    </figure>
  );
}
