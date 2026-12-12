import { useTranslation } from 'react-i18next'
import { INVITE_PATH } from '../lib/router'

/** Shown for any address other than the invite. The URL is left as typed. */
export default function NotFound() {
  const { t } = useTranslation()
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#4a0c17] px-6 text-center text-cream">
      <p className="font-serif text-6xl" style={{ color: '#ffe9a8' }}>
        404
      </p>
      <h1 className="font-serif text-2xl">{t('notFound.title')}</h1>
      <p className="max-w-sm text-sm text-cream/85">{t('notFound.body')}</p>
      <a href={INVITE_PATH} className="mt-2 min-h-11 rounded-full px-6 py-3 font-semibold" style={{ background: '#e0b04a', color: '#2b1a05' }}>
        {t('notFound.home')}
      </a>
    </main>
  )
}
