import { useTranslation } from 'react-i18next'
import { family } from '../data/event'
import { asLang, pick } from '../lib/localize'

export default function Family() {
  const { t, i18n } = useTranslation()
  const lang = asLang(i18n.language)

  return (
    <section id="family" aria-labelledby="family-title" className="mx-auto max-w-xl px-4 py-12">
      <h2 id="family-title" className="text-center font-serif text-3xl text-maroon">
        {t('family.title')}
      </h2>
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {family.map((m, i) => (
          <li key={i} className="rounded-2xl border border-gold/40 bg-white p-5 text-center shadow-sm">
            <p className="font-semibold text-ink">{m.name}</p>
            <p className="mt-1 text-sm text-ink/80">{pick(m.role, lang)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
