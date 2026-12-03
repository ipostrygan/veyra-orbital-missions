import type { TierId } from "./mission"

/**
 * The editorial half of a mission, keyed by the API's tier slug: the words
 * the tier cards and the /reserve cabin step both tell about each tier.
 */
export type MissionStory = {
  readonly id: TierId
  readonly name: string
  /** One line under the name. */
  readonly summary: string
  readonly features: readonly string[]
  readonly mostRequested: boolean
}

export const missionStories: readonly MissionStory[] = [
  {
    id: "orbit",
    name: "Orbit",
    summary: "A week above the world, in a cabin of your own.",
    features: [
      "Private cabin with an Earth-facing window",
      "Twelve weeks of flight preparation",
      "Chef-prepared tasting menu in orbit",
      "Sixteen sunrises a day",
    ],
    mostRequested: false,
  },
  {
    id: "apogee",
    name: "Apogee",
    summary: "The long view, and a step outside.",
    features: [
      "Private window suite, edge-to-edge glass",
      "One guided spacewalk",
      "Priority cupola hours at sunrise",
      "Personal flight surgeon, training to recovery",
    ],
    mostRequested: true,
  },
  {
    id: "zenith",
    name: "Zenith",
    summary: "Ten nights and the whole top deck.",
    features: [
      "The entire top deck, for your party alone",
      "Launch window set around you",
      "Dedicated crew of four",
      "Ten nights, three more sunrises than most",
    ],
    mostRequested: false,
  },
]
