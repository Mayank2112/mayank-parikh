import { useTranslation } from 'react-i18next'
import { useExperience } from '../../experience/ExperienceContext'
import LanguageToggle from '../LanguageToggle'
import MusicController from './MusicController'

/**
 * Controls that stay on screen throughout: music, language, and skip (welcome only).
 * Kept at the top so the bottom of every scene stays free for its own actions.
 */
export default function ExperienceChrome() {
  const { t } = useTranslation()
  const { view, skipIntro, transitioning, autoPlaying } = useExperience()

  // During the automatic timeline sequence the speaker and language controls are hidden.
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-2 px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
      <div className="pointer-events-auto flex items-center gap-2">
        {!autoPlaying && <MusicController />}
        {view.kind === 'welcome' && !autoPlaying && (
          <button
            type="button"
            onClick={skipIntro}
            disabled={transitioning}
            className="min-h-11 rounded-full border border-gold/60 bg-black/40 px-4 text-sm text-cream backdrop-blur focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {t('nav.skip')}
          </button>
        )}
      </div>
      {!autoPlaying && (
        <div className="pointer-events-auto">
          <LanguageToggle />
        </div>
      )}
    </header>
  )
}
