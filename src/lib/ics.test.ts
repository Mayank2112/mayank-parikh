import { describe, expect, it } from 'vitest'
import { buildIcs, escapeIcsText, toIcsUtc } from './ics'
import type { EventItem } from '../data/event'

const event: EventItem = {
  id: 'test-event',
  name: { en: 'Sangeet, Night', hi: 'संगीत', gu: 'સંગીત' },
  date: '2027-02-02',
  startTime: '11:45',
  endTime: '13:00',
  description: { en: 'Line one\nLine two; done', hi: 'x', gu: 'y' },
}

describe('toIcsUtc', () => {
  it('converts IST wall-clock time to UTC', () => {
    // 11:45 IST = 06:15 UTC
    expect(toIcsUtc('2027-02-02', '11:45')).toBe('20270202T061500Z')
  })

  it('rejects invalid input', () => {
    expect(() => toIcsUtc('not-a-date', '10:00')).toThrow()
  })
})

describe('escapeIcsText', () => {
  it('escapes commas, semicolons, backslashes and newlines', () => {
    expect(escapeIcsText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne')
  })
})

describe('buildIcs', () => {
  const now = new Date('2026-12-12T00:00:00Z')
  const ics = buildIcs({ event, lang: 'en', location: 'Manmandir Garden', now })

  it('wraps the event in a valid VCALENDAR/VEVENT envelope', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('BEGIN:VEVENT\r\n')
    expect(ics).toContain('END:VEVENT\r\n')
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true)
  })

  it('uses UTC start and end times from the IST values', () => {
    expect(ics).toContain('DTSTART:20270202T061500Z')
    // 13:00 IST = 07:30 UTC
    expect(ics).toContain('DTEND:20270202T073000Z')
  })

  it('escapes summary and description and includes location', () => {
    expect(ics).toContain('SUMMARY:Sangeet\\, Night')
    expect(ics).toContain('DESCRIPTION:Line one\\nLine two\\; done')
    expect(ics).toContain('LOCATION:Manmandir Garden')
  })

  it('defaults the end time to start + 2 hours when endTime is missing', () => {
    const noEnd = { ...event, endTime: undefined }
    const out = buildIcs({ event: noEnd, lang: 'en', location: 'X', now })
    expect(out).toContain('DTSTART:20270202T061500Z')
    expect(out).toContain('DTEND:20270202T081500Z')
  })

  it('uses CRLF line endings', () => {
    expect(ics.split('\r\n').length).toBeGreaterThan(5)
    expect(ics.includes('\n') && !ics.includes('\r\n')).toBe(false)
  })
})
