import { useTranslation } from 'react-i18next'
import { LANGUAGES, setLanguage } from '../i18n'
import { asLang } from '../lib/localize'

export default function LanguageToggle() {
  const { t, i18n } = useTranslation()
  const current = asLang(i18n.language)

  return (
    <div role="group" aria-label={t('hero.langLabel')} className="inline-flex rounded-full border border-maroon/40 bg-white/80 p-1">
      {LANGUAGES.map((l) => {
        const active = l.code === current
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLanguage(l.code)}
            aria-pressed={active}
            lang={l.code}
            className={`min-h-11 min-w-11 rounded-full px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              active ? 'bg-maroon text-white' : 'text-maroon hover:bg-maroon/10'
            }`}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}
