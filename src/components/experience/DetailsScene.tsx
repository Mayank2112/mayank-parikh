import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useExperience } from '../../experience/ExperienceContext'
import { audio } from '../../audio/audioEngine'
import { publicUrl } from '../../config/assets'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'
import Venue from '../Venue'
import Family from '../Family'
import SongRequests from '../SongRequests'

const CARD = 'rounded-2xl border border-gold/50 bg-black/45 p-5 backdrop-blur'
const GOLD_TEXT = { color: '#ffe9a8' }
const SECONDARY = 'min-h-11 rounded-full border border-gold/70 px-5 font-semibold text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold'

/** Final scene: practical details, sharing, song requests, volume, replay. Scrolls inside the scene only. */
export default function DetailsScene() {
  const { t } = useTranslation()
  const { backToOverview, transitioning } = useExperience()
  const [volume, setVolume] = useState(audio.getVolume())
  return (
    <section aria-labelledby="details-title" className="relative h-full w-full overflow-y-auto overscroll-contain text-cream">
      {/* Same backdrop as the overview: the blurred venue photo (already soft, so no extra blur) with a maroon tint */}
      <div
        aria-hidden="true"
        className="fixed inset-0"
        style={{ backgroundImage: `url(${publicUrl('images/venue-overview.png')})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      <div aria-hidden="true" className="fixed inset-0 bg-[#4a0c17]/45" />
      <GoldenParticles color="255,217,122" density={0.7} />
      <FlowerShower variant="ambient" count={8} rose />

      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-32 pt-[calc(env(safe-area-inset-top)+4rem)] text-center">
        <h2 id="details-title" className="font-serif text-3xl tracking-wide" style={GOLD_TEXT}>
          {t('details.title')}
        </h2>

        <div className={`${CARD} flex flex-col items-center gap-3`}>
          <label className="flex min-h-11 items-center justify-center gap-3 text-sm">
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
              className="h-11 w-40 accent-[#e0b04a]"
            />
          </label>
        </div>

        <div className={CARD}>
          <Venue />
        </div>

        <div className={CARD}>
          <Family />
        </div>

        <div className={CARD}>
          <SongRequests />
        </div>

        <button
          type="button"
          onClick={backToOverview}
          disabled={transitioning}
          className={`${SECONDARY} mx-auto`}
        >
          {t('scenes.back')}
        </button>
      </div>
    </section>
  )
}
