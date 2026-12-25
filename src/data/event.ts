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
  groom: { en: 'Mayank', hi: 'मयंक', gu: 'મયંક' } as Localized,
  bride: { en: 'Aakansha', hi: 'आकांक्षा', gu: 'આકાંક્ષા' } as Localized,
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
  address: 'Silicon City, Indore',
  // [PLACEHOLDER] Paste the real Google Maps share link here.
  mapsUrl: 'https://maps.google.com/?q=Manmandir+Garden+Silicon+City+Indore',
}

/**
 * The groom's family, as named in the invitation lines. Hindi and Gujarati spellings are transliterations
 * and need review. Saurabh (jiju) is stored but not in the invitation lines yet.
 */
export const relatives = {
  groom: { en: 'Mayank Parikh', hi: 'मयंक परीख', gu: 'મયંક પરીખ' } as Localized,
  dadaji: { en: 'Late Hasmukh Bhai Parikh', hi: 'स्व. हसमुख भाई परीख', gu: 'સ્વ. હસમુખ ભાઈ પરીખ' } as Localized,
  dadiji: { en: 'Late Kanak Ben Parikh', hi: 'स्व. कनक बेन परीख', gu: 'સ્વ. કનક બેન પરીખ' } as Localized,
  papa: { en: 'Yogendra Parikh', hi: 'योगेंद्र परीख', gu: 'યોગેન્દ્ર પરીખ' } as Localized,
  mummy: { en: 'Archana Parikh', hi: 'अर्चना परीख', gu: 'અર્ચના પરીખ' } as Localized,
  didi: { en: 'Anjali Parikh', hi: 'अंजलि परीख', gu: 'અંજલિ પરીખ' } as Localized,
  jiju: { en: 'Saurabh Parikh', hi: 'सौरभ परीख', gu: 'સૌરભ પરીખ' } as Localized,
  /** Didi and Jiju together, as shown on the "only brother of" line. */
  didiJiju: { en: 'Mrs. Anjali Saurabh Parikh', hi: 'श्रीमती अंजलि सौरभ परीख', gu: 'શ્રીમતી અંજલિ સૌરભ પરીખ' } as Localized,
  nephew: { en: 'Pransh', hi: 'प्रांश', gu: 'પ્રાંશ' } as Localized,
  brideFather: { en: 'Ashok Kunjbihari Shah', hi: 'अशोक कुंजबिहारी शाह', gu: 'અશોક કુંજબિહારી શાહ' } as Localized,
  brideMother: { en: 'Sangeeta Shah', hi: 'संगीता शाह', gu: 'સંગીતા શાહ' } as Localized,
  /** Bride's full name, shown with the groom's at the end of the introduction. */
  brideFull: { en: 'Aakansha Shah', hi: 'आकांक्षा शाह', gu: 'આકાંક્ષા શાહ' } as Localized,
}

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
