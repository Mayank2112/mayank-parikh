import { useExperience } from '../../experience/ExperienceContext'
import LanguageToggle from '../LanguageToggle'
import MusicController from './MusicController'

/**
 * Controls that stay at the top of the screen: music and language.
 * They are hidden on the welcome gate (the intro screen) and during the automatic timeline sequence.
 * Kept at the top so the bottom of every scene stays free for its own actions.
 */
export default function ExperienceChrome() {
  const { view, autoPlaying } = useExperience()
  const hidden = view.kind === 'welcome' || autoPlaying

  if (hidden) return null

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-2 px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
      <div className="pointer-events-auto flex items-center gap-2">
        <MusicController />
      </div>
      <div className="pointer-events-auto">
        <LanguageToggle />
      </div>
    </header>
  )
}
