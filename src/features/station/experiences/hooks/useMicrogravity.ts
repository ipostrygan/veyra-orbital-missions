"use client";

import { useEffect, useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/** The floating field runs from 768px with motion allowed; below that the cards are a swipeable row. */
const FIELD = `(min-width: 48rem) and ${MOTION_OK}`;

/** Must match the field's CSS `perspective`, so pushes line up with what the eye sees. */
export const FIELD_PERSPECTIVE = 1400;

/** Spring stiffness; damping is critical (2√k), so cards settle without overshoot, like expo.out. */
const STIFFNESS = 30;
const DAMPING = 2 * Math.sqrt(STIFFNESS);
/** The cursor pushes cards within this radius, hardest at the centre. */
const PUSH_RADIUS = 300;
/** Peak push, in px/s². Divided by STIFFNESS it gives the largest displacement: about 60px. */
const PUSH = 1800;

type Vec3 = { x: number; y: number; z: number };

type Body = {
  readonly element: HTMLElement;
  /** Resting place: x and y as fractions of the field, z in px (the `--x/--y/--z` CSS variables). */
  readonly home: Vec3;
  readonly position: Vec3;
  readonly velocity: Vec3;
  readonly rotation: Vec3;
  opacity: number;
  /** Per-card phases, so no two cards drift in step. */
  readonly phase: readonly number[];
};

const variable = (element: HTMLElement, name: string): number =>
  Number.parseFloat(element.style.getPropertyValue(name)) || 0;

/** Slow, incommensurate sines: a drift that never visibly repeats. */
function drift(time: number, phase: readonly number[]): { offset: Vec3; rotation: Vec3 } {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = phase;
  return {
    offset: {
      x: 14 * Math.sin(time * 0.23 + a) + 7 * Math.sin(time * 0.41 + b),
      y: 18 * Math.sin(time * 0.19 + c) + 6 * Math.sin(time * 0.37 + d),
      z: 36 * Math.sin(time * 0.15 + e),
    },
    rotation: {
      x: 6 * Math.sin(time * 0.17 + b),
      y: 8 * Math.sin(time * 0.13 + d),
      z: 2.5 * Math.sin(time * 0.11 + f),
    },
  };
}

/** Frame-rate independent approach of `value` toward `target` at `rate` per second. */
const approach = (value: number, target: number, rate: number, dt: number): number =>
  value + (target - value) * (1 - Math.exp(-rate * dt));

/**
 * Cards floating in microgravity. Every `[data-float]` child of the field
 * hangs around its resting place (`--x`, `--y`, `--z`), drifting and
 * tumbling slowly. The mouse pushes cards gently out of its way, except the
 * one under it (or keyboard-focused), which steadies and comes forward. When
 * a card is `focused` it flies to the left of centre, clear of the detail
 * sheet, and the rest fall back and dim.
 *
 * A spring simulation rather than tweens, because pushes and focus changes
 * interrupt each other at any moment. It writes transforms directly, runs
 * only while the field is on screen, and is off below 768px and for reduced
 * motion, where the CSS resting places stand.
 */
export function useMicrogravity<T extends HTMLElement>(focused: number | null) {
  const ref = useRef<T>(null);
  const focus = useRef<number | null>(focused);
  useEffect(() => {
    focus.current = focused;
  }, [focused]);

  useGSAP(
    () => {
      const field = ref.current;
      if (!field) return;

      const mm = gsap.matchMedia();
      mm.add(FIELD, () => {
        const stage = field.querySelector<HTMLElement>('[data-field="stage"]');
        const bodies: Body[] = Array.from(field.querySelectorAll<HTMLElement>("[data-float]"), (element, index) => {
          const home = { x: variable(element, "--x"), y: variable(element, "--y"), z: variable(element, "--z") };
          return {
            element,
            home,
            position: { x: home.x * field.clientWidth, y: home.y * field.clientHeight, z: home.z },
            velocity: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            opacity: 1,
            phase: [0, 1, 2, 3, 4, 5].map((k) => index * 1.618 + k * 2.399),
          };
        });

        let width = field.clientWidth;
        let height = field.clientHeight;
        const resize = new ResizeObserver(() => {
          width = field.clientWidth;
          height = field.clientHeight;
        });
        resize.observe(field);

        let onScreen = true;
        const visibility = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          if (entry) onScreen = entry.isIntersecting;
        });
        visibility.observe(field);

        // Pointer, relative to the field's centre; only a mouse pushes.
        const pointer = { x: 0, y: 0, active: false };
        let held = -1;
        const tilt = { x: 0, y: 0 };
        const indexOf = (target: EventTarget | null): number => {
          const card = target instanceof Element ? target.closest<HTMLElement>("[data-float]") : null;
          return bodies.findIndex((body) => body.element === card);
        };
        const onMove = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          const box = field.getBoundingClientRect();
          pointer.x = event.clientX - box.left - box.width / 2;
          pointer.y = event.clientY - box.top - box.height / 2;
          pointer.active = true;
          held = indexOf(event.target);
        };
        const onLeave = () => {
          pointer.active = false;
          held = -1;
        };
        const onFocusIn = (event: FocusEvent) => {
          held = indexOf(event.target);
        };
        const onFocusOut = () => {
          held = -1;
        };
        field.addEventListener("pointermove", onMove);
        field.addEventListener("pointerleave", onLeave);
        field.addEventListener("focusin", onFocusIn);
        field.addEventListener("focusout", onFocusOut);

        const tick = (time: number, deltaMs: number) => {
          if (!onScreen) return;
          const dt = Math.min(deltaMs / 1000, 1 / 30);
          const focusedIndex = focus.current;

          bodies.forEach((body, index) => {
            const isFocused = focusedIndex === index;
            const isHeld = focusedIndex === null && held === index;
            const motion = drift(time, body.phase);

            // Where the spring pulls this card now.
            const target: Vec3 = isFocused
              ? { x: -0.2 * width, y: 0, z: 300 }
              : focusedIndex !== null
                ? { x: body.home.x * width * 1.25, y: body.home.y * height * 1.25, z: body.home.z - 420 }
                : {
                    x: body.home.x * width + motion.offset.x * (isHeld ? 0.3 : 1),
                    y: body.home.y * height + motion.offset.y * (isHeld ? 0.3 : 1),
                    z: body.home.z + (isHeld ? 70 : motion.offset.z),
                  };

            const force: Vec3 = {
              x: STIFFNESS * (target.x - body.position.x) - DAMPING * body.velocity.x,
              y: STIFFNESS * (target.y - body.position.y) - DAMPING * body.velocity.y,
              z: STIFFNESS * (target.z - body.position.z) - DAMPING * body.velocity.z,
            };

            // The push, measured where the card appears after perspective.
            if (pointer.active && focusedIndex === null && !isHeld) {
              const scale = FIELD_PERSPECTIVE / (FIELD_PERSPECTIVE - body.position.z);
              const dx = body.position.x * scale - pointer.x;
              const dy = body.position.y * scale - pointer.y;
              const distance = Math.hypot(dx, dy);
              if (distance > 1 && distance < PUSH_RADIUS) {
                const strength = PUSH * (1 - distance / PUSH_RADIUS) ** 2;
                force.x += (dx / distance) * strength;
                force.y += (dy / distance) * strength;
                force.z -= strength * 0.6;
              }
            }

            body.velocity.x += force.x * dt;
            body.velocity.y += force.y * dt;
            body.velocity.z += force.z * dt;
            body.position.x += body.velocity.x * dt;
            body.position.y += body.velocity.y * dt;
            body.position.z += body.velocity.z * dt;

            const steady = isFocused || isHeld ? 0.15 : 1;
            body.rotation.x = approach(body.rotation.x, motion.rotation.x * steady, 4, dt);
            body.rotation.y = approach(body.rotation.y, motion.rotation.y * steady, 4, dt);
            body.rotation.z = approach(body.rotation.z, motion.rotation.z * steady, 4, dt);
            body.opacity = approach(body.opacity, focusedIndex === null || isFocused ? 1 : 0.14, 5, dt);

            const { position: p, rotation: r } = body;
            body.element.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, ${p.z.toFixed(2)}px) rotateX(${r.x.toFixed(2)}deg) rotateY(${r.y.toFixed(2)}deg) rotateZ(${r.z.toFixed(2)}deg)`;
            body.element.style.opacity = body.opacity.toFixed(3);
          });

          // The whole field leans a little toward the cursor.
          const lean = pointer.active && focusedIndex === null;
          tilt.x = approach(tilt.x, lean ? (-pointer.y / height) * 6 : 0, 2.5, dt);
          tilt.y = approach(tilt.y, lean ? (pointer.x / width) * 8 : 0, 2.5, dt);
          if (stage) stage.style.transform = `rotateX(${tilt.x.toFixed(3)}deg) rotateY(${tilt.y.toFixed(3)}deg)`;
        };
        gsap.ticker.add(tick);

        return () => {
          gsap.ticker.remove(tick);
          resize.disconnect();
          visibility.disconnect();
          field.removeEventListener("pointermove", onMove);
          field.removeEventListener("pointerleave", onLeave);
          field.removeEventListener("focusin", onFocusIn);
          field.removeEventListener("focusout", onFocusOut);
          for (const body of bodies) {
            body.element.style.removeProperty("transform");
            body.element.style.removeProperty("opacity");
          }
          stage?.style.removeProperty("transform");
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return ref;
}
