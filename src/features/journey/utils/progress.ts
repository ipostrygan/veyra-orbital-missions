/**
 * What the scroll timeline hands the 3D scene, written by GSAP and read
 * every frame. Both are measured in chapters.
 */
export type JourneyProgress = {
  /** 0 to 3: which look and ring pose, eased through each hand-over. */
  chapter: number;
  /** 0 to the timeline's length: the raw playhead, for scroll-linked spin. */
  position: number;
};
