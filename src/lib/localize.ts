import type { Lang, Localized } from '../data/event'

/** Pick the text for a language, falling back to English. */
export function pick(text: Localized, lang: string): string {
  const key = (['en', 'hi', 'gu'] as const).includes(lang as Lang) ? (lang as Lang) : 'en'
  return text[key] || text.en
}

/** Lang from i18next's language code (defensive). */
export function asLang(code: string): Lang {
  return code === 'hi' || code === 'gu' ? code : 'en'
}
