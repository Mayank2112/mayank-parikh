/**
 * ============================================================
 *  PLACEHOLDER SERVICE — future backend integration
 *  There is no backend yet. These functions are stubs that
 *  keep data local (localStorage) so the UI can be built now.
 *  When an API exists, replace the bodies with fetch() calls
 *  and keep the function signatures the same.
 * ============================================================
 */

export interface RsvpPayload {
  name: string
  attending: boolean
  guests: number
  note?: string
}

export interface SongRequestPayload {
  name: string
  song: string
  moment: string
  dedication?: string
}

export interface SongRequestRecord extends SongRequestPayload {
  id: string
  createdAt: string
}

// TODO(backend): replace with POST {API_BASE}/rsvp
export async function submitRsvp(_payload: RsvpPayload): Promise<void> {
  throw new Error('RSVP API not configured yet.')
}

const SONGS_KEY = 'invite-song-requests'

// TODO(backend): replace with POST {API_BASE}/song-requests
export async function submitSongRequest(payload: SongRequestPayload): Promise<SongRequestRecord> {
  const record: SongRequestRecord = {
    ...payload,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  }
  const list = loadLocalSongRequests()
  localStorage.setItem(SONGS_KEY, JSON.stringify([...list, record]))
  return record
}

// TODO(backend): replace with GET {API_BASE}/song-requests
export function loadLocalSongRequests(): SongRequestRecord[] {
  try {
    return JSON.parse(localStorage.getItem(SONGS_KEY) ?? '[]') as SongRequestRecord[]
  } catch {
    return []
  }
}

export function removeLocalSongRequest(id: string): SongRequestRecord[] {
  const next = loadLocalSongRequests().filter((r) => r.id !== id)
  localStorage.setItem(SONGS_KEY, JSON.stringify(next))
  return next
}
