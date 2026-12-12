import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useExperience } from '../../experience/ExperienceContext'
import { audio } from '../../audio/audioEngine'
import { themes } from '../../config/themes'
import { couple, inviteUrl } from '../../data/event'
import { asLang, pick } from '../../lib/localize'
import { nativeShare, copyText, whatsAppShareUrl } from '../../lib/share'
import Venue from '../Venue'
import Family from '../Family'
import SongRequests from '../SongRequests'

/** Final scene: practical details, sharing, song requests, volume, replay. Scrolls inside the scene only. */
export default function DetailsScene() {
  const { t, i18n } = useTranslation()
  const { backToOverview, transitioning } = useExperience()
  const theme = themes.wedding
  const [volume, setVolume] = useState(audio.getVolume())
  const [status, setStatus] = useState<string | null>(null)

  const lang = asLang(i18n.language)
  const coupleNames = `${pick(couple.groom, lang)} & ${pick(couple.bride, lang)}`
  const shareText = t('share.message', { couple: coupleNames })

  async function onShare() {
    const result = await nativeShare({ title: t('share.invite'), text: shareText, url: inviteUrl })
    if (result === 'unsupported') {
      const ok = await copyText(inviteUrl)
      setStatus(ok ? t('share.linkCopied') : t('venue.copyFailed'))
    }
  }

  return (
    <section
      aria-labelledby="details-title"
      className="relative h-full w-full overflow-y-auto overscroll-contain"
      style={{ background: theme.background, color: theme.text }}
    >
      <div className="mx-auto max-w-xl px-4 pb-32 pt-[calc(env(safe-area-inset-top)+4rem)] text-center">
        <h2 id="details-title" className="font-serif text-3xl" style={{ color: '#4a0c17' }}>
          {t('details.title')}
        </h2>

        <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onShare}
            className="min-h-11 rounded-full bg-maroon px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {t('share.invite')}
          </button>
          <a
            href={whatsAppShareUrl(`${shareText} ${inviteUrl}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center justify-center rounded-full bg-[#1f7a3d] px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {t('share.whatsApp')}
          </a>
        </div>
        <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm">{status}</p>

        <label className="mt-4 flex min-h-11 items-center justify-center gap-3 text-sm">
          <span>{t('music.volume')}</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value)
              setVolume(v)
              audio.setVolume(v)
            }}
            className="h-11 w-40 accent-maroon"
          />
        </label>

        <div className="mt-8 text-left">
          <Venue />
          <Family />
          <SongRequests />
        </div>

        <button
          type="button"
          onClick={backToOverview}
          disabled={transitioning}
          className="mx-auto mt-8 flex min-h-11 items-center justify-center rounded-full border border-maroon px-6 font-semibold text-maroon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {t('scenes.back')}
        </button>
      </div>
    </section>
  )
}
