/**
 * Visual asset registry. Every entry in weddingEvents.ts that references an
 * image or video uses a path under public/. Missing files fall back to the
 * built-in SVG/CSS visuals, so the site never shows a broken image.
 *
 * Asset specs (aspect ratio, duration, format) are in docs/ASSETS.md.
 */

/** Resolve a path under public/ against the deployed base URL. */
export function publicUrl(path: string): string {
  const base = import.meta.env.BASE_URL || './'
  return `${base}${path.replace(/^\.?\//, '')}`
}

/** Images that must be ready before the first scene appears. Keep this empty unless needed. */
export const criticalAssets: string[] = []

/** Warm the browser cache for an upcoming scene image. Lazy, fire-and-forget. */
export function prefetchImage(path: string): void {
  const img = new Image()
  img.decoding = 'async'
  img.src = publicUrl(path)
}

/** Resolves when the image has loaded or failed (never rejects). */
export function preloadImage(path: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => resolve()
    img.src = publicUrl(path)
  })
}
