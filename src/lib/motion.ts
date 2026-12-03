/**
 * The reduced-motion media queries, in one place. GSAP's `matchMedia`
 * takes them as conditions; one-off checks (a scroll, a single tween)
 * call `prefersReducedMotion()`; components that must re-render when the
 * setting changes use the `usePrefersReducedMotion` hook.
 */

export const MOTION_OK = "(prefers-reduced-motion: no-preference)"
export const MOTION_REDUCED = "(prefers-reduced-motion: reduce)"

/** Whether the visitor asked for reduced motion, right now. Browser only. */
export const prefersReducedMotion = (): boolean => window.matchMedia(MOTION_REDUCED).matches
