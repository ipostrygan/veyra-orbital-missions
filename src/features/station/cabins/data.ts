import type { StaticImageData } from "next/image"
import type { CabinType, CabinView } from "@/contracts"
// NASA photographs of the ISS Cupola (public domain), baked to greyscale.
import cupolaPhoto from "@/assets/photos/cabins/cupola.jpg"
import dawnlinePhoto from "@/assets/photos/cabins/dawnline.jpg"
import horizonPhoto from "@/assets/photos/cabins/horizon.jpg"

/** What the page shows about a cabin; the API owns its name and figures. */
export type CabinSpecs = Pick<CabinType, "slug" | "name" | "sizeM2" | "view" | "maxGuests" | "priceModifierUsd">

/** The editorial half of a cabin: photograph and words, keyed by the API's slug. */
export type CabinStory = {
  readonly slug: string
  readonly photo: StaticImageData
  readonly alt: string
  readonly focus: string
  readonly summary: string
  readonly features: readonly string[]
  readonly credit: string
}

export type Cabin = CabinStory & { readonly specs: CabinSpecs }

/** The three cabins the chapter features, smallest to largest. */
export const cabinStories: readonly CabinStory[] = [
  {
    slug: "dawnline-cabin",
    photo: dawnlinePhoto,
    alt: "A round window looking straight down on snow-capped mountains",
    focus: "45% 50%",
    summary: "Faces the direction of travel, so the horizon lights up here first at every sunrise.",
    features: ["Round window, 0.8 m across", "Sleep pod with circadian lighting", "Private hygiene module"],
    credit: "NASA · ISS Expedition 43",
  },
  {
    slug: "horizon-suite",
    photo: horizonPhoto,
    alt: "Wide windows framing the blue curve of the Earth",
    focus: "50% 55%",
    summary: "Edge-to-edge glass and the long curve of the planet, from the bed and from the lounge.",
    features: ["Wraparound horizon windows", "Separate lounge and sleep pod", "Private dining on request"],
    credit: "NASA · ISS Expedition 36",
  },
  {
    slug: "cupola-residence",
    photo: cupolaPhoto,
    alt: "A seven-window observation dome, Earth visible through every pane",
    focus: "38% 50%",
    summary: "Seven windows and a view in every direction, for up to four guests.",
    features: ["Seven-window observation dome", "Two sleep pods for four guests", "A host on every pass"],
    credit: "NASA · ISS Expedition 43",
  },
]

/**
 * The same figures as `supabase/seed.sql`. The page renders with these, then
 * swaps in GET /api/cabins once the chapter is near, so the layout never
 * waits on the network and still reads if the API is down.
 */
export const seededSpecs: readonly CabinSpecs[] = [
  { slug: "dawnline-cabin", name: "Dawnline Cabin", sizeM2: 12.5, view: "horizon", maxGuests: 2, priceModifierUsd: 400_000 },
  { slug: "horizon-suite", name: "Horizon Suite", sizeM2: 18, view: "horizon", maxGuests: 2, priceModifierUsd: 1_100_000 },
  { slug: "cupola-residence", name: "Cupola Residence", sizeM2: 24, view: "panoramic", maxGuests: 4, priceModifierUsd: 2_400_000 },
]

export const viewLabels: Record<CabinView, string> = {
  nadir: "Earth below",
  horizon: "Horizon",
  zenith: "Deep space",
  panoramic: "Panoramic",
}

/** Joins stories with specs by slug; a slug the API no longer lists keeps its seeded figures. */
export function joinCabins(specs: readonly CabinSpecs[]): Cabin[] {
  return cabinStories.map((story) => {
    const match =
      specs.find((spec) => spec.slug === story.slug) ?? seededSpecs.find((spec) => spec.slug === story.slug)
    if (!match) throw new Error(`No specs for cabin "${story.slug}"`)
    return { ...story, specs: match }
  })
}
