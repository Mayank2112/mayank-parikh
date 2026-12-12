/** Upper limit for a guest name taken from the URL. */
const MAX_LENGTH = 60

/**
 * Read the guest name from a query string such as "?to=Rahul%20Sharma".
 * Returns null when no usable name is given, so the caller can show a default.
 * The name is only ever rendered as text, never as HTML.
 */
export function guestNameFromSearch(search: string): string | null {
  const raw = new URLSearchParams(search).get('to')
  if (!raw) return null
  // Drop control characters and collapse whitespace.
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_LENGTH)
  return cleaned.length > 0 ? cleaned : null
}
