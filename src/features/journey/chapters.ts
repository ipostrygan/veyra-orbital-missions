import type { StaticImageData } from "next/image"
// Imported, not served from /public, so next/image can size and hash them.
// NASA photographs (public domain), baked to greyscale.
import launchPhoto from "@/assets/photos/journey/launch.jpg"
import orbitPhoto from "@/assets/photos/journey/orbit.jpg"
import returnPhoto from "@/assets/photos/journey/return.jpg"
import stationPhoto from "@/assets/photos/journey/station.jpg"

export type ChapterId = "launch" | "orbit" | "station" | "return"

export type Chapter = {
  readonly id: ChapterId
  /** Italic serif title, shown inside the sphere. */
  readonly title: string
  readonly quote: string
  /** Mono label above the title. */
  readonly mark: string
  readonly photo: StaticImageData
  /** Keeps the subject clear of the sphere where the crop allows. */
  readonly focus: string
  readonly credit: string
}

export const chapters: readonly Chapter[] = [
  {
    id: "launch",
    title: "Launch",
    quote: "Eight minutes and the ground lets go.",
    mark: "Day 01 · T+00:08:42",
    photo: launchPhoto,
    focus: "50% 60%",
    credit: "NASA / Sam Lott",
  },
  {
    id: "orbit",
    title: "Orbit",
    quote: "Ninety-two minutes to circle everything you know.",
    mark: "Day 01 · 408 km",
    photo: orbitPhoto,
    focus: "50% 40%",
    credit: "NASA · ISS Expedition 40",
  },
  {
    id: "station",
    title: "Station",
    quote: "Breakfast over the Pacific, dinner over the Alps.",
    mark: "Days 02 – 06",
    photo: stationPhoto,
    focus: "50% 50%",
    credit: "NASA · ISS Expedition 38",
  },
  {
    id: "return",
    title: "Return",
    quote: "Fire on the windows, then the sea, then home.",
    mark: "Day 07 · Splashdown",
    photo: returnPhoto,
    focus: "50% 50%",
    credit: "NASA · Mercury MA-9, 1963",
  },
]

/**
 * Timeline beats, in chapters: each one rests for HOLD, then the next takes
 * over during MOVE. Chapter `i` is fully on screen from `i` to `i + HOLD`.
 */
export const BEAT = { HOLD: 0.62, MOVE: 0.38 } as const

/** Where chapter `index` starts handing over to the next one. */
export const handoverAt = (index: number): number => index + BEAT.HOLD

/** The timeline's full length: every hand-over plus the last chapter's rest. */
export const JOURNEY_LENGTH = chapters.length - 1 + BEAT.HOLD
