"use client";

import { useCallback, useRef } from "react";
import { registerIntroAsset, settleIntroAsset, trackIntroAsset } from "@/features/intro/introAssets";
import { introPlayed, onIntroLaunch } from "@/features/intro/introStore";
import { deferInContext, gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { LIMB_TOP } from "@/components/three/planet/config";

const SCENE_CHUNK = "hero-scene-chunk";
const SCENE_FRAME = "hero-scene-frame";

const RISE = { duration: 2.8, ease: "expo.out" } as const;

/**
 * The hero's half of the intro hand-off.
 * The horizon light's core starts exactly where the loader's launch point
 * was (the vertical centre) and looks identical, so when the loader
 * disappears nothing changes on screen. From there the flare spreads into
 * a horizon line, and once the scene is ready the line settles down onto
 * the limb (LIMB_TOP) as the planet rises to meet it.
 *
 * Also registers the scene chunk and first compiled frame as intro assets.
 * `rise` (0 → 1) is read by the 3D scene every frame. It stays at 1 when
 * the intro was skipped or motion is reduced: the planet is simply at rest.
 */
export function useHorizonHandoff<T extends HTMLElement>(loadScene: () => Promise<unknown>) {
  const ref = useRef<T>(null);
  const rise = useRef(1);
  const sceneReady = useRef(false);
  const startRise = useRef<(() => void) | null>(null);

  const onSceneReady = useCallback(() => {
    settleIntroAsset(SCENE_FRAME);
    sceneReady.current = true;
    startRise.current?.();
  }, []);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;

      registerIntroAsset(SCENE_FRAME);
      trackIntroAsset(SCENE_CHUNK, loadScene());

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, (context) => {
        if (!introPlayed()) return;

        const flare = root.querySelector<HTMLElement>('[data-horizon="flare"]');
        const bloom = root.querySelector<HTMLElement>('[data-horizon="bloom"]');
        // From the limb up to the viewport's centre, where the loader's dot is.
        const toCentre = () => -(LIMB_TOP - 0.5) * (root.offsetParent?.clientHeight ?? window.innerHeight);
        gsap.set(root, { y: toCentre });
        gsap.set(flare, { scaleX: 0 });
        gsap.set(bloom, { opacity: 0 });
        rise.current = 0;

        let launched = false;
        let rising = false;
        const tryRise = deferInContext(context, () => {
          if (!launched || !sceneReady.current || rising) return;
          rising = true;
          gsap.to(rise, { current: 1, ...RISE });
          gsap.to(root, { y: 0, ...RISE });
        });
        startRise.current = tryRise;

        const stopListening = onIntroLaunch(
          deferInContext(context, () => {
            launched = true;
            gsap
              .timeline()
              .to(flare, { scaleX: 1, duration: 1.8, ease: "expo.out" }, 0.05)
              .to(bloom, { opacity: 1, duration: 2.4, ease: "power2.out" }, 0.1);
            tryRise();
          }),
        );

        return () => {
          stopListening();
          startRise.current = null;
          rise.current = 1;
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return { ref, rise, onSceneReady };
}
