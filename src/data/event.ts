/**
 * Shared guest-facing data: couple, hosts, venue, family.
 * Event schedule and scenes live in src/config/weddingEvents.ts.
 * UI strings live in src/i18n/locales/*.json.
 */

export type Lang = 'en' | 'hi' | 'gu'

/** Text shown in each supported language. */
export type Localized = Record<Lang, string>

export const TIMEZONE = 'Asia/Kolkata'

/** [PLACEHOLDER] Replace with the real names. */
export const couple = {
  groom: { en: '[Groom Name]', hi: '[दूल्हे का नाम]', gu: '[વરરાજાનું નામ]' } as Localized,
  bride: { en: '[Bride Name]', hi: '[दुल्हन का नाम]', gu: '[કન્યાનું નામ]' } as Localized,
}

/** [PLACEHOLDER] Host names. */
export const hosts: Localized = {
  en: '[Host names]',
  hi: '[मेज़बानों के नाम]',
  gu: '[યજમાનોનાં નામ]',
}

export const dates = {
  start: '2027-02-01',
  end: '2027-02-02',
}

export const venue = {
  name: 'Manmandir Garden',
  address: 'Silicon City, Indore, Madhya Pradesh, India',
  // [PLACEHOLDER] Paste the real Google Maps share link here.
  mapsUrl: 'https://maps.google.com/?q=Manmandir+Garden+Silicon+City+Indore',
}

export interface FamilyMember {
  name: string
  role: Localized
}

/** [PLACEHOLDER] Replace with real family names and roles. */
export const family: FamilyMember[] = [
  { name: '[Name]', role: { en: '[Father of the Groom]', hi: '[दूल्हे के पिता]', gu: '[વરરાજાના પિતા]' } },
  { name: '[Name]', role: { en: '[Mother of the Groom]', hi: '[दूल्हे की माता]', gu: '[વરરાજાના માતા]' } },
  { name: '[Name]', role: { en: '[Father of the Bride]', hi: '[दुल्हन के पिता]', gu: '[કન્યાના પિતા]' } },
  { name: '[Name]', role: { en: '[Mother of the Bride]', hi: '[दुल्हन की माता]', gu: '[કન્યાના માતા]' } },
]

/** Public invite URL used by share buttons. [PLACEHOLDER] */
export const inviteUrl = 'https://mayank2112.github.io/mayank-parikh/wedding/invite'

/** Shape used by the .ics generator. */
export interface EventItem {
  id: string
  name: Localized
  /** YYYY-MM-DD in IST. */
  date: string
  /** 24h HH:mm in IST. */
  startTime: string
  endTime?: string
  description: Localized
  isMainCeremony?: boolean
}
