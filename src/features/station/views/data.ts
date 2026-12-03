import type { StaticImageData } from "next/image"
// NASA photographs (public domain), colour pulled back to 42%.
import dayPhoto from "@/assets/photos/views/day.jpg"
import nightPhoto from "@/assets/photos/views/night.jpg"

/** A place pinned to a point on the photograph, in fractions of its width and height. */
export type ViewTag = {
  readonly name: string
  /** Mono detail under the name: a time, coordinates. */
  readonly detail: string
  readonly x: number
  readonly y: number
  /** Which side of the pin the label sits on; "left" for pins near the right edge. */
  readonly side?: "left" | "right"
  /** Pins this far from the focus fall outside a phone's crop; they stay in the list for screen readers. */
  readonly wideOnly?: boolean
}

export type ViewPass = {
  readonly id: "day" | "night"
  readonly label: string
  readonly photo: StaticImageData
  readonly alt: string
  /** The point kept on screen when the photograph is cropped, in fractions. */
  readonly focus: { readonly x: number, readonly y: number }
  readonly tags: readonly ViewTag[]
  readonly credit: string
}

/**
 * Two passes about forty-five minutes apart: the day side over the Sahara,
 * then the night side under the southern lights. The tags name what NASA's
 * captions say is in each frame.
 */
export const passes: readonly ViewPass[] = [
  {
    id: "day",
    label: "Day side · Pass 0417",
    photo: dayPhoto,
    alt: "The Earth from orbit by day: Saharan dust blowing out over the Atlantic from the coast of Western Sahara",
    focus: { x: 0.74, y: 0.55 },
    tags: [
      { name: "Sahara · 06:42 UTC", detail: "24°N 13°W", x: 0.71, y: 0.73 },
      { name: "Saharan dust", detail: "Over the Atlantic", x: 0.46, y: 0.47, wideOnly: true },
      { name: "Fuerteventura", detail: "Canary Islands", x: 0.93, y: 0.13, side: "left", wideOnly: true },
    ],
    credit: "NASA · ISS Expedition 7",
  },
  {
    id: "night",
    label: "Night side · Pass 0417",
    photo: nightPhoto,
    alt: "The Earth from orbit by night: curtains of the aurora australis rising above the curve of the planet",
    focus: { x: 0.6, y: 0.5 },
    tags: [
      { name: "Aurora australis", detail: "07:27 UTC · 61°S 96°E", x: 0.56, y: 0.42 },
      { name: "Southern Indian Ocean", detail: "Below, in the dark", x: 0.34, y: 0.78, wideOnly: true },
    ],
    credit: "NASA · ISS Expedition 65",
  },
]
