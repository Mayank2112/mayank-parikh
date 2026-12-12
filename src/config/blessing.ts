/**
 * Lord Ganesha blessing sequence. Assets live under public/.
 *
 * portrait: large devotional depiction (WebP, portrait, ~1080×1500, transparent or dark background).
 *           Until it exists, the timeline idol is enlarged instead.
 * palm / head: positions as % of the idol image, used to place the blessing glow and halo.
 *              The defaults are estimates. Calibrate them once the final portrait is in place.
 */
export const ganeshBlessing = {
  portrait: 'images/ganesha-divine.webp', // [ASSET] see docs/ASSETS.md
  fallback: 'icons/events/ganesh.png',
  palm: { x: 34, y: 50 },
  head: { x: 50, y: 18 },
}
