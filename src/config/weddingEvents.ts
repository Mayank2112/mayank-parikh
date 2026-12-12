/**
 * ============================================================
 *  WEDDING CONFIG: the single place to edit the schedule.
 *
 *  The timeline shows events in the order listed here.
 *  To add an event, add one object. Use null for date, startTime
 *  or venue until they are confirmed; the guest sees "To be announced".
 *  Everything marked [PLACEHOLDER] must be replaced before launch.
 * ============================================================
 */

import type { EventItem, Localized } from '../data/event'
import type { ThemeId } from './themes'
import type { TrackId } from './audio'

/**
 * blessing:    Ganesh-style. Hand glow, radiant light, Om, flower shower, then back to the timeline.
 * turmeric:    Haldi-style. Bowl appears, turmeric splash, marigold burst.
 * celebration: Generic. Marigold burst.
 */
export type ExperienceKind = 'blessing' | 'turmeric' | 'celebration'

/** Timeline artwork: public/icons/events/<name>.png. */
export type EventIcon = 'ganesh' | 'haldi' | 'sangeet' | 'baarat' | 'shadi'

export interface MediaConfig {
  /** Still image, WebP preferred. Path under public/. */
  image?: string
  /** Optional looping MP4/WebM. Skipped for reduced-motion users. */
  video?: string
  /** Where the blessing glow sits, as % of the scene width/height. */
  blessingPoint?: { x: number; y: number }
}

export interface WeddingEvent {
  id: string
  title: Localized
  blurb: Localized
  /** YYYY-MM-DD in IST, or null. */
  date: string | null
  /** 24h HH:mm in IST, or null. */
  startTime: string | null
  endTime?: string | null
  venue: string | null
  theme: ThemeId
  experience: ExperienceKind
  icon: EventIcon
  music: TrackId
  media?: MediaConfig
}

export const weddingEvents: WeddingEvent[] = [
  {
    id: 'ganesh-pujan',
    title: { en: 'Ganesh Pujan', hi: 'गणेश पूजन', gu: 'ગણેશ પૂજન' },
    blurb: {
      en: 'May this beautiful beginning bring happiness, prosperity and blessings.',
      hi: 'यह सुंदर शुभारंभ सुख, समृद्धि और आशीर्वाद लाए।',
      gu: 'આ સુંદર શુભારંભ સુખ, સમૃદ્ધિ અને આશીર્વાદ લાવે.',
    },
    date: '2027-02-01', // [PLACEHOLDER]
    startTime: '09:00', // [PLACEHOLDER]
    venue: 'Manmandir Garden', // [PLACEHOLDER]
    theme: 'divine',
    experience: 'blessing',
    icon: 'ganesh',
    music: 'ganesh',
    media: {
      image: 'images/ganesh-blessing.webp', // [ASSET] see docs/ASSETS.md
      video: 'video/ganesh-blessing.mp4', // [ASSET] optional
      blessingPoint: { x: 50, y: 42 },
    },
  },
  {
    id: 'haldi',
    title: { en: 'Haldi Ceremony', hi: 'हल्दी समारोह', gu: 'હળદર વિધિ' },
    blurb: {
      en: 'A cheerful turmeric celebration with family and friends.',
      hi: 'परिवार और मित्रों के साथ हल्दी का उत्सव।',
      gu: 'પરિવાર અને મિત્રો સાથે હળદરનો ઉત્સવ.',
    },
    date: '2027-02-01', // [PLACEHOLDER]
    startTime: '13:00', // [PLACEHOLDER]
    venue: 'Manmandir Garden', // [PLACEHOLDER]
    theme: 'turmeric',
    experience: 'turmeric',
    icon: 'haldi',
    music: 'haldi',
    media: { image: 'images/haldi-canopy.webp' }, // [ASSET] see docs/ASSETS.md
  },
  {
    id: 'sangeet',
    title: { en: 'Sangeet Night', hi: 'संगीत संध्या', gu: 'સંગીત સંધ્યા' },
    blurb: {
      en: 'An evening filled with music, magical performances, dance, and unforgettable memories.',
      hi: 'संगीत, जादुई प्रस्तुतियों, नृत्य और अविस्मरणीय यादों से भरी एक शाम।',
      gu: 'સંગીત, જાદુઈ પ્રસ્તુતિઓ, નૃત્ય અને અવિસ્મરણીય યાદોથી ભરેલી એક સાંજ.',
    },
    date: '2027-02-01',
    startTime: '19:00',
    venue: null, // [PLACEHOLDER] venue not yet confirmed
    theme: 'sangeet',
    experience: 'celebration',
    icon: 'sangeet',
    music: 'celebration',
    media: { image: 'images/sangeet-background.webp' },
  },
  {
    id: 'baarat',
    title: { en: 'Baarat', hi: 'बारात', gu: 'જાન' },
    blurb: { en: '[Short description]', hi: '[संक्षिप्त विवरण]', gu: '[ટૂંકું વર્ણન]' },
    date: '2027-02-02', // [PLACEHOLDER]
    startTime: '19:00', // [PLACEHOLDER]
    venue: 'Manmandir Garden', // [PLACEHOLDER]
    theme: 'reception',
    experience: 'celebration',
    icon: 'baarat',
    music: 'celebration',
    media: { image: 'images/reception-background.webp' },
  },
  {
    id: 'shadi',
    title: { en: 'Shadi', hi: 'शादी', gu: 'લગ્ન' },
    blurb: { en: 'Hastmilap, the sacred union.', hi: 'हस्तमिलाप, पवित्र बंधन।', gu: 'હસ્તમેળાપ, પવિત્ર બંધન.' },
    date: '2027-02-02',
    startTime: '11:45',
    endTime: null,
    venue: 'Manmandir Garden',
    theme: 'wedding',
    experience: 'celebration',
    icon: 'shadi',
    music: 'celebration',
    media: { image: 'images/wedding-background.webp' },
  },
]

/** Look up an event by id. Returns undefined for unknown ids. */
export function findEvent(id: string): WeddingEvent | undefined {
  return weddingEvents.find((e) => e.id === id)
}

/** Convert a scheduled event to the shape the .ics generator needs. Returns null if not scheduled. */
export function toEventItem(event: WeddingEvent): EventItem | null {
  if (!event.date || !event.startTime) return null
  return {
    id: event.id,
    name: event.title,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime ?? undefined,
    description: event.blurb,
  }
}
