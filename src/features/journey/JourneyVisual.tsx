"use client";

import dynamic from "next/dynamic";
import { type RefObject, Suspense, useCallback, useRef, useState } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useInView } from "@/hooks/useInView";
import { useNearView } from "@/hooks/useNearView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/cn";
import type { JourneyProgress } from "./utils/progress";

const JourneyScene = dynamic(() => import("./scene/JourneyScene"), { ssr: false, loading: () => null });

/**
 * The sphere and its rings, over the photographs and under the copy.
 * three.js loads only as the chapter comes within a screen of the
 * viewport, renders only while it is on screen, and fades in once its
 * first frame is drawn. Not mounted at all for reduced motion, where the
 * chapters read as a still sequence; if WebGL fails, the photographs and
 * copy carry the chapter on their own.
 */
export function JourneyVisual({ progress }: { readonly progress: RefObject<JourneyProgress> }) {
  const reducedMotion = usePrefersReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const near = useNearView(frame, "150% 0px");
  const inView = useInView(frame);
  const [ready, setReady] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);

  return (
    <div
      ref={frame}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 z-10 transition-opacity duration-1000 ease-out-expo motion-reduce:hidden",
        !ready && "opacity-0",
      )}
    >
      {near && !reducedMotion ? (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <JourneyScene active={inView} progress={progress} onReady={handleReady} />
          </Suspense>
        </ErrorBoundary>
      ) : null}
    </div>
  );
}
