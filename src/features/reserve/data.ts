import type { StaticImageData } from "next/image";
import type { SuiteId, TierId } from "@/domain/mission";
// NASA photographs (public domain), already graded for the landing page.
import orbitPhoto from "@/assets/photos/journey/orbit.jpg";
import cupolaPhoto from "@/assets/photos/cabins/cupola.jpg";
import horizonPhoto from "@/assets/photos/cabins/horizon.jpg";
import observationPhoto from "@/assets/photos/experiences/observation.jpg";
import spacewalkPhoto from "@/assets/photos/experiences/spacewalk.jpg";
import stargazingPhoto from "@/assets/photos/experiences/stargazing.jpg";

/** The pictures and the words the cabin step adds to the mission model. */

export type Picture = { readonly photo: StaticImageData; readonly alt: string; readonly focus: string };

export const tierPictures: Readonly<Record<TierId, Picture>> = {
  orbit: { photo: orbitPhoto, alt: "The blue curve of the Earth seen from orbit", focus: "50% 40%" },
  apogee: { photo: spacewalkPhoto, alt: "A spacewalker in a white suit, the Earth reflected in a gold visor", focus: "50% 45%" },
  zenith: { photo: stargazingPhoto, alt: "The Milky Way above the glowing edge of the Earth at night", focus: "50% 50%" },
};

export type SuiteSpecs = Picture & {
  /** As seeded; the API's own figures replace `maxGuests` once it answers. */
  readonly sizeM2: number;
  readonly maxGuests: number;
  readonly line: string;
};

export const suiteSpecs: Readonly<Record<SuiteId, SuiteSpecs>> = {
  dome: {
    photo: cupolaPhoto,
    alt: "A seven-window observation dome, Earth visible through every pane",
    focus: "38% 50%",
    sizeM2: 24,
    maxGuests: 4,
    line: "Seven windows, a view in every direction.",
  },
  window: {
    photo: horizonPhoto,
    alt: "Wide windows framing the blue curve of the Earth",
    focus: "50% 55%",
    sizeM2: 18,
    maxGuests: 2,
    line: "Edge-to-edge glass along the horizon.",
  },
  deck: {
    photo: observationPhoto,
    alt: "The curve of the Earth at night under a field of stars",
    focus: "50% 50%",
    sizeM2: 11,
    maxGuests: 2,
    line: "Facing up, into the deep field.",
  },
};
