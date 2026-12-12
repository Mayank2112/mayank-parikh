import type { EventItem, Lang } from '../data/event'

/** IST is a fixed UTC+05:30 offset with no DST, so the conversion is exact. */
const IST_OFFSET = '+05:30'

/** Format "YYYY-MM-DD" + "HH:mm" (IST) as a UTC ICS timestamp: YYYYMMDDTHHmmssZ. */
export function toIcsUtc(date: string, time: string): string {
  const d = new Date(`${date}T${time}:00${IST_OFFSET}`)
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date/time: ${date} ${time}`)
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/** RFC 5545 text escaping. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/** Fold lines longer than 75 octets per RFC 5545 (approximated by characters). */
function foldLine(line: string): string {
  if (line.length <= 75) return line
  const parts: string[] = []
  let rest = line
  parts.push(rest.slice(0, 75))
  rest = rest.slice(75)
  while (rest.length > 74) {
    parts.push(' ' + rest.slice(0, 74))
    rest = rest.slice(74)
  }
  if (rest.length) parts.push(' ' + rest)
  return parts.join('\r\n')
}

export interface IcsOptions {
  event: EventItem
  lang: Lang
  /** Used for the location and the event URL. */
  location: string
  url?: string
  /** Fixed "now" for deterministic tests. */
  now?: Date
  /** Defaults to a 2-hour event when no end time is set. */
  defaultDurationMinutes?: number
}

/** Build the text of a single-event .ics file. */
export function buildIcs({
  event,
  lang,
  location,
  url,
  now = new Date(),
  defaultDurationMinutes = 120,
}: IcsOptions): string {
  const start = new Date(`${event.date}T${event.startTime}:00${IST_OFFSET}`)
  const end = event.endTime
    ? new Date(`${event.date}T${event.endTime}:00${IST_OFFSET}`)
    : new Date(start.getTime() + defaultDurationMinutes * 60_000)

  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const uid = `${event.id}-${event.date}@wedding-invite`

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wedding Invite//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toIcsUtc(event.date, event.startTime)}`,
    `DTEND:${end.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `SUMMARY:${escapeIcsText(event.name[lang] || event.name.en)}`,
    `DESCRIPTION:${escapeIcsText(event.description[lang] || event.description.en)}`,
    `LOCATION:${escapeIcsText(location)}`,
  ]
  if (url) lines.push(`URL:${escapeIcsText(url)}`)
  lines.push('END:VEVENT', 'END:VCALENDAR')

  return lines.map(foldLine).join('\r\n') + '\r\n'
}

/** Trigger a browser download of the .ics file. */
export function downloadIcs(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
