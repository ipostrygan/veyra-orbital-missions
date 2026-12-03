<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# VEYRA ORBITAL — project context

## Brief
Launch website for VEYRA ORBITAL, a fictional company selling week-long stays on a private space station in low Earth orbit. First flights 2031. Audience: wealthy, design-conscious travellers. Feel: premium, calm, cinematic. A visitor should want to book within 10 seconds.
This is a 72-hour test task. It is graded on visual design and typography (25), motion and interaction (20), code quality and architecture (20), the full-stack part (10), responsiveness, performance and accessibility (10), AI workflow (10), and detail (5).
Quality bar: arianatmar.com, linear.app, stripe.com. Take inspiration, never copy.

## Hard rules
- Own design only: no templates, no Framer/Webflow. Libraries and AI-generated images are fine.
- Fully responsive from 375px to 1920px, fast on mobile, full prefers-reduced-motion support.
- Small, meaningful commits (conventional commits). Never squash.
- Keep AI_NOTES.md updated as we go: how Claude was used, key prompts, where it got things wrong and how that was fixed, what was written by hand.

## Art direction
- Dark and cinematic: SpaceX-style full-bleed chapters, Linear-level restraint.
- Colour: bg #050507, surfaces #0C0C10 / #131318, hairlines rgba(255,255,255,0.08). Text #EDEDEA, muted 60% and 38%. One accent, "re-entry orange" #FF5A1F, used only for CTAs, markers and live states. An atmosphere blue #7FA8FF only inside 3D glow.
- Three typefaces with strict roles:
  1. Neo-grotesk display (e.g. "Inter Display", "Neue Haas" alternative "Geist"): huge sizes (clamp up to 14vw), tight tracking -0.04em, sentence case.
  2. Editorial serif italic (e.g. "Instrument Serif" or "PP Editorial"): pull quotes and chapter titles only.
  3. Mono (e.g. "Geist Mono" / "JetBrains Mono"): uppercase 11px labels with 0.12em tracking, telemetry, coordinates, indexes like "001 / ’31".
- Details: numbered indexes, live UTC clock and "T-minus to first launch" counter in the header, giant faint background words, hairline rules, square arrow buttons next to pill CTAs.
- Motion: expo.out / power4.out, 0.9–1.4s, masked line reveals, word-by-word colour reveals (muted to full on scroll), scroll-scrubbed pinned chapters. Nothing bouncy. Every interactive element has hover, focus and press states.

## Code standards
Strict TS, no any. Feature folders (features/hero, features/journey, …). Animations in hooks (useScrollChapter, useMaskReveal). 3D lazy-loaded with Suspense. Semantic HTML, visible focus, WCAG AA. Lighthouse 90+ on mobile.
Async code uses async/await, never promise chains (.then/.catch/.finally): failures go through try/catch, and an effect declares an async function and calls it, checking a `cancelled` flag after each await. ESLint rejects .then and .finally; .catch stays allowed only for Zod schemas.
No `void` operator before a call (`void load()`): call async functions plainly, and let them handle their own failures so nothing rejects unhandled. ESLint's no-void enforces it.
No semicolons in TS/JS (CSS and GLSL keep theirs). Interface and type members go one per line with no delimiter. ESLint Stylistic's semi and member-delimiter-style enforce it, and `eslint --fix` applies it. Where ASI would need a leading semicolon (a line starting with `(` or `[`), restructure the code instead.
