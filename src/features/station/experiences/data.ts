import type { StaticImageData } from "next/image"
// NASA photographs (public domain), cropped and baked to greyscale.
import diningPhoto from "@/assets/photos/experiences/dining.jpg"
import observationPhoto from "@/assets/photos/experiences/observation.jpg"
import spacewalkPhoto from "@/assets/photos/experiences/spacewalk.jpg"
import stargazingPhoto from "@/assets/photos/experiences/stargazing.jpg"
import sunrisePhoto from "@/assets/photos/experiences/sunrise.jpg"
import yogaPhoto from "@/assets/photos/experiences/yoga.jpg"

/** A card's resting place in the field: x and y in fractions of the field from its centre, z in px. */
export type Orbit = { readonly x: number, readonly y: number, readonly z: number }

export type Experience = {
  readonly id: string
  readonly title: string
  /** When on the week it happens. */
  readonly when: string
  readonly duration: string
  readonly host: string
  readonly summary: string
  readonly detail: string
  readonly photo: StaticImageData
  readonly alt: string
  readonly credit: string
  readonly orbit: Orbit
}

/**
 * Six experiences, three either side of the headline at different depths,
 * so the words in the middle are never covered.
 */
export const experiences: readonly Experience[] = [
  {
    id: "spacewalk",
    title: "A tethered spacewalk",
    when: "Day 05",
    duration: "2 h 30 min",
    host: "Two crew beside you",
    summary: "Step outside on a tether, with nothing beneath you but the Pacific.",
    detail:
      "Six weeks of training on the ground and a morning in the airlock lead to this: the hatch opens, and you go out hand over hand along the truss, clipped to the station, with the planet turning slowly under your boots.",
    photo: spacewalkPhoto,
    alt: "A spacewalker in a white suit, the Earth reflected in a gold visor",
    credit: "NASA · ISS Expedition 32",
    orbit: { x: -0.32, y: -0.26, z: -120 },
  },
  {
    id: "dining",
    title: "Zero-G dining",
    when: "Every evening",
    duration: "90 min",
    host: "Menu by our chef",
    summary: "A tasting menu for a room without a table.",
    detail:
      "Courses arrive sealed and drift to your hand; sauces hold together as floating spheres. The window is the centrepiece, and the view changes between every course.",
    photo: diningPhoto,
    alt: "Food packets floating in the air of a station module",
    credit: "NASA · ISS Expedition 36",
    orbit: { x: -0.38, y: 0.03, z: 50 },
  },
  {
    id: "observation",
    title: "Earth with an astronaut",
    when: "Day 03",
    duration: "60 min",
    host: "With a veteran astronaut",
    summary: "Learn to read the planet from someone who has circled it a thousand times.",
    detail:
      "Storms forming over the Atlantic, the lights of cities you have lived in, the river you grew up beside: an astronaut guide shows you where to look, and how to photograph it through the glass.",
    photo: observationPhoto,
    alt: "The curve of the Earth at night under a field of stars",
    credit: "NASA · ISS Expedition 62",
    orbit: { x: 0.32, y: -0.25, z: 30 },
  },
  {
    id: "yoga",
    title: "Orbital yoga",
    when: "Each morning",
    duration: "45 min",
    host: "Guided",
    summary: "A stretch with nowhere to end.",
    detail:
      "Without weight, every pose is held by breath alone. A slow practice by the window that teaches your body which way is up, and then that it no longer matters.",
    photo: yogaPhoto,
    alt: "A thin bright line of atmosphere along the dark limb of the Earth",
    credit: "NASA · ISS Expedition 58",
    orbit: { x: 0.39, y: 0.05, z: -150 },
  },
  {
    id: "stargazing",
    title: "Dome stargazing",
    when: "Every night pass",
    duration: "45 min",
    host: "Lights down, dome open",
    summary: "No air, no twinkle: more stars than you have ever seen.",
    detail:
      "On the night side the station dims to red, the dome covers open, and the sky switches on. With no atmosphere in the way the stars hold perfectly still, and the Milky Way has texture.",
    photo: stargazingPhoto,
    alt: "The Milky Way above the glowing edge of the Earth at night",
    credit: "NASA · ISS Expedition 44",
    orbit: { x: 0.28, y: 0.31, z: 80 },
  },
  {
    id: "sunrise",
    title: "The sunrise ritual",
    when: "Every 92 minutes",
    duration: "8 min",
    host: "The whole station",
    summary: "Once a day, everyone stops to watch it together.",
    detail:
      "Sixteen times a day a thin blue line catches fire along the horizon. Once each day, at the same pass, the crew and guests gather at the windows in silence and watch one together.",
    photo: sunrisePhoto,
    alt: "The sun breaking over the Earth's horizon in a thin band of light",
    credit: "NASA · ISS Expedition 66",
    orbit: { x: -0.28, y: 0.3, z: -30 },
  },
]
