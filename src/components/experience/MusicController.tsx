import { useTranslation } from 'react-i18next'
import { Volume2, VolumeX } from 'lucide-react'
import { useExperience } from '../../experience/ExperienceContext'
import { tracks } from '../../config/audio'

/** Floating music on/off. The first tap also starts the experience's audio. */
export default function MusicController() {
  const { t } = useTranslation()
  const { musicOn, toggleMusic, track } = useExperience()
  const trackTitle = tracks[track].title

  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-pressed={musicOn}
      aria-label={`${musicOn ? t('nav.musicOff') : t('nav.musicOn')}: ${trackTitle}`}
      title={trackTitle}
      className="flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/70 bg-black/40 px-3 text-cream backdrop-blur focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      {musicOn ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
    </button>
  )
}
