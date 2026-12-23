/** True when the site is shown inside another page's iframe. Client only. */
export function isFramed() {
  return typeof window !== "undefined" && window.self !== window.top;
}

/**
 * Runs before first paint so CSS can drop intro animation in frames
 * without waiting for hydration (see `html[data-framed]` in globals.css).
 */
export const framedScript =
  "if(window.self!==window.top)document.documentElement.setAttribute('data-framed','')";
