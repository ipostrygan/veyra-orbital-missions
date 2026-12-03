/** Intro timing and the contract between the inline script, CSS and the store. */
export const INTRO = {
  /** The loader never leaves before this, even with every asset cached. */
  minMs: 1800,
  /** Fail-safe: past this the loader leaves whatever is still loading. */
  maxMs: 4500,
  /** sessionStorage key: present once the intro has played this session. */
  storageKey: "veyra:intro",
  /**
   * If the app never takes over (script error, chunk failure), the inline
   * script releases the page itself after this long.
   */
  rescueMs: 7000,
} as const;

/**
 * Values of `data-intro` on <html>. CSS keys off them:
 * - play: decided before first paint, loader visible, waiting for React
 * - running: React owns the loader
 * - done / skip: page visible (skip = not played this load)
 */
export type IntroAttribute = "play" | "running" | "done" | "skip";

/**
 * Runs synchronously in <head>, before first paint, so a returning visitor
 * never sees a flash of the loader and a first visit never flashes the page.
 * Plays only on the home page, only once per session, never on deep links.
 */
export const introScript = `(function(){var d=document.documentElement,s="skip";try{if(location.pathname==="/"&&!location.hash&&!sessionStorage.getItem("${INTRO.storageKey}"))s="play"}catch(e){}d.setAttribute("data-intro",s);if(s==="play")setTimeout(function(){if(d.getAttribute("data-intro")==="play")d.setAttribute("data-intro","done")},${INTRO.rescueMs})})()`;
