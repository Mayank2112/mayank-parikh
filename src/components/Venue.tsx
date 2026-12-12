import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { venue } from '../data/event'
import { copyText } from '../lib/share'

export default function Venue() {
  const { t } = useTranslation()
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function onCopy() {
    const ok = await copyText(`${venue.name}, ${venue.address}`)
    setStatus(ok ? 'copied' : 'failed')
  }

  return (
    <section id="venue" aria-labelledby="venue-title" className="mx-auto max-w-xl px-4 py-12 text-center">
      <h2 id="venue-title" className="font-serif text-3xl text-maroon">
        {t('venue.title')}
      </h2>
      <p className="mt-4 text-xl font-semibold text-ink">{venue.name}</p>
      <address className="mt-1 not-italic text-ink/90">{venue.address}</address>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {/* maps.google.com links open the native Maps app on phones */}
        <a
          href={venue.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-center rounded-full bg-maroon px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {t('venue.openMaps')}
        </a>
        <button
          type="button"
          onClick={onCopy}
          className="min-h-11 rounded-full border border-maroon px-5 font-semibold text-maroon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {t('venue.copyAddress')}
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-ink">
        {status === 'copied' && t('venue.copied')}
        {status === 'failed' && t('venue.copyFailed')}
      </p>
    </section>
  )
}
