"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Each step arrives the house way: its `[data-step-enter]` blocks rise
 * 28px and fade in on expo.out, staggered. On a step change (not the first
 * render) focus moves to the step's `[data-step-heading]`, so keyboard and
 * screen-reader users start at the top of the new step, and the panel is
 * scrolled into view if the visitor was further down. Reduced motion: no
 * tween, just the focus.
 */
export function useStepEnter<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null);
  // The step last entered. Compared, not flagged: StrictMode runs the effect
  // twice on mount, and that must not count as a step change.
  const previous = useRef<string | null>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;

      const changed = previous.current !== null && previous.current !== key;
      previous.current = key;
      if (changed) {
        const header = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) * 16 || 64;
        const top = root.getBoundingClientRect().top;
        if (top < header) {
          window.scrollTo({
            top: window.scrollY + top - header - 32,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
        }
        root.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true });
      }

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          root.querySelectorAll("[data-step-enter]"),
          // Opacity, not autoAlpha: `visibility: hidden` would blur the heading just focused.
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.07, clearProps: "opacity,transform" },
        );
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [key] },
  );

  return ref;
}
