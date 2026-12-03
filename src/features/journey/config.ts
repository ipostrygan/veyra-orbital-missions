/**
 * The sphere's on-screen diameter, shared by the DOM (which sets the copy
 * inside it) and the camera (which is placed so the unit sphere matches).
 * Kept free of three.js so the page can import it without the 3D chunk.
 */
export const SPHERE = { vw: 0.64, vh: 0.46 } as const;

/** The same size as a CSS length. */
export const SPHERE_CSS = `min(${SPHERE.vw * 100}vw, ${SPHERE.vh * 100}svh)`;
