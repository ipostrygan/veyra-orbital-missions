# VEYRA ORBITAL

Launch website for VEYRA ORBITAL, a fictional company selling week-long stays on a private station in low Earth orbit. First flights 2031.

## Stack
- Next.js 16 (App Router, Cache Components, Turbopack), React 19, strict TypeScript
- Tailwind CSS 4: all design tokens live in [src/app/globals.css](src/app/globals.css)
- GSAP + ScrollTrigger for motion, Lenis for smooth scroll
- three.js + React Three Fiber for the hero planet and the journey sphere, lazy-loaded, with custom GLSL shaders

- Next.js route handlers + Supabase (Postgres) for the reservations API, Zod 4 for the contract

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

### Database
Run [supabase/migrations/](supabase/migrations/) and then [supabase/seed.sql](supabase/seed.sql) in your Supabase project, using `supabase db push` with the CLI or the SQL editor. The seed adds 3 tiers, 6 cabins and 12 departures across 2031–2032 (VX-01 and VX-02 are sold out), plus a few fictional reservations. It is safe to run again.

| Variable | |
| --- | --- |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SECRET_KEY` | Secret (or legacy `service_role`) key, server only |
| `ALLOWED_ORIGINS` | Comma-separated origins allowed to call `/api` from a browser |

## API

Every response is JSON. Success is `{ data }`. Every error is `{ error: { code, message, fields? } }`.

| | | |
| --- | --- | --- |
| `GET` | `/api/tiers` | Cached for hours |
| `GET` | `/api/cabins` | Cached for hours |
| `GET` | `/api/departures` | Upcoming flights with live `seatsRemaining`, never cached |
| `POST` | `/api/reservations` | Needs an `Idempotency-Key` header, and `medicalDeclaration` and `acceptTerms` set to `true` in the body. `201`, `409` sold out / not enough seats / closed, `422` with `fields`, `429` |
| `GET` | `/api/reservations/:reference` | Public view: no phone, date of birth or full email |

How it holds up:
- **No overbooking.** `create_reservation` (in the migration) runs in one transaction. It takes `SELECT … FOR UPDATE` on the departure row, counts seats, prices the booking from the database and inserts the reservation. supabase-js can't hold a transaction open, so this lives in Postgres and is called over RPC.
- **No double submits.** The idempotency key is checked under the same lock. A retry with the same key and body returns the original reservation with `Idempotent-Replayed: true`. The same key with a different body gets `422 IDEMPOTENCY_KEY_REUSED`.
- **Rate limits** are counted in Postgres (fixed window, IPs hashed), so they hold across serverless instances: 10 bookings per 10 minutes, and 30 lookups per minute so short references can't be guessed quickly.
- **CORS** is set in [src/proxy.ts](src/proxy.ts) from `ALLOWED_ORIGINS`.
- **RLS** is on for every table with no policies. Only the server's secret key can read or write.

## Structure

```
supabase/              Migration (schema, booking + rate-limit functions) and seed
src/
  app/                 Root layout, page, global tokens
    api/               Route handlers: tiers, cabins, departures, reservations
  contracts/           Zod schemas + error shape, imported by both server and browser
  server/              Server-only: env, Supabase client, HTTP helpers, rate limit, queries
  proxy.ts             CORS for /api
  domain/              The booking model every feature shares, pure (no React): the mission (tier, suite, party,
                       season, experience) and its price, the API catalogue laid over it, the tier stories
  assets/photos/       NASA photographs (journey, cabins, views, experiences), imported by any feature that shows them
  features/            One folder per chapter of the page. A feature imports from domain/, components/,
                       hooks/ and lib/, never from another feature
    header/            Nav, live UTC clock, T-minus counter
    hero/              Pinned hero chapter: masked headline, scroll-driven Earth
    journey/           Pinned LAUNCH → ORBIT → STATION → RETURN scene: photographs, HUD, one scrubbed timeline
      scene/           Lazy R3F scene: morphing sphere shader, rings of text on a CanvasTexture, camera fit
    station/           The station chapter, composed of:
      cabins/          Pinned "Nowhere to go but up" stage: cards grow between CSS slot boxes; figures from GET /api/cabins
      views/           Pinned day → night passes, places pinned to points on cover-framed photographs
      experiences/     Cards floating in CSS 3D on a spring simulation; a snap row on phones
    reserve/           /reserve: Date → Cabin → Guests → Confirm. Form model on the API's own field schemas, state in a pure
                       reducer, draft in sessionStorage, step in the URL, idempotent submit, success with the hero's planet and an .ics
    footer/
  components/
    ui/                Primitives: CtaLink, Label, Rule, MaskText, RevealWords, SplitWords, BackgroundWord, Sheet (native modal dialog)
    three/             ReadySignal, shared by the 3D scenes
      earth/           Earth, atmosphere and point shaders, textures, quality tiers
      planet/          Lazy R3F planet scene shared by the hero and the held-seat page: Earth, starfield,
                       orbit with the station, camera framing on the limb (LIMB_TOP)
    SmoothScroll.tsx   Lenis, synced to the GSAP ticker
    ErrorBoundary.tsx  Keeps a failed enhancement (WebGL) from taking the page down
  hooks/               useMaskReveal, useWordReveal, useScrollChapter, useInView, useNearView, useNow, usePrefersReducedMotion,
                       useRetained, useHydrated, useIntroPhase, useManifest (live prices and seats)
  lib/                 Typed API client, GSAP setup, reduced-motion queries, fonts, site constants, number/price/date
                       formatting (format.ts), the UTC clock and countdown (time.ts)
    intro/             The intro's phase store, asset tracker and timing, read by every chapter that hands off from the loader
```

## Conventions
- Shared code (`components/`, `hooks/`, `lib/`, `domain/`) never imports from `features/`.
- Inside a feature: components, content (`data.ts`, `chapters.ts`) and constants (`config.ts`) at the root; hooks in `hooks/`; logic, types and stores in `utils/`; the lazy 3D scene in `scene/`.
- Animations live in hooks, never inline in components. Every hook goes through `gsap.matchMedia`, so `prefers-reduced-motion: reduce` gets the final state with no motion.
- Colour, type and easing come only from theme tokens (`bg-surface`, `text-fg-muted`, `font-serif`, `label-mono`, `ease-out-expo`). Tailwind's default palette is switched off.
- Accent orange is for CTAs, markers and live states only.

## Credits
Journey photographs by NASA (public domain), converted to greyscale: Artemis II at Launch Pad 39B (Sam Lott), ISS040-E-80833 (Expedition 40), ISS038-E-13587 (the Cupola, Expedition 38) and S63-09630 (Mercury MA-9 splashdown, 1963). From [images.nasa.gov](https://images.nasa.gov); NASA does not endorse this project.

Station photographs by NASA (public domain), from [images.nasa.gov](https://images.nasa.gov). Cabins, in greyscale: the ISS Cupola (ISS043-E-193556, ISS036-E-005944, ISS043-E-284928). Views, colour pulled back to 42%: Saharan dust over Western Sahara (ISS007-E-08259) and the aurora australis over the southern Indian Ocean (ISS065-E-214281). Experiences, cropped and in greyscale: ISS032-E-025174, ISS036-E-019775, ISS062-E-081621, ISS058-E-001781, ISS044-E-045215, ISS066-E-091822. Crops leave out faces and agency markings.

Simplex noise in the journey shader: [webgl-noise](https://github.com/ashima/webgl-noise) by Ashima Arts and Stefan Gustavson (MIT).

Earth textures (day, night, clouds) by [Solar System Scope](https://www.solarsystemscope.com/textures/), CC BY 4.0, based on NASA imagery. Resized and recompressed for the web: 4K/2K for desktop, 1K for phones.

See [AGENTS.md](AGENTS.md) for the full brief and [AI_NOTES.md](AI_NOTES.md) for how AI was used.
