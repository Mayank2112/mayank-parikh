import { useTranslation } from 'react-i18next'
import { ExperienceProvider, useExperience, type View } from './experience/ExperienceContext'
import { criticalAssets } from './config/assets'
import { findEvent } from './config/weddingEvents'
import { asLang, pick } from './lib/localize'
import LoadingScreen from './components/LoadingScreen'
import ExperienceChrome from './components/experience/ExperienceChrome'
import WelcomeScene from './components/experience/WelcomeScene'
import OverviewScene from './components/experience/OverviewScene'
import GaneshPujanScene from './components/experience/GaneshPujanScene'
import HaldiScene from './components/experience/HaldiScene'
import EventScene from './components/experience/EventScene'
import DetailsScene from './components/experience/DetailsScene'

/** Picks the screen for the current view. Add new experiences here. */
function ViewRouter({ view }: { view: View }) {
  const { t, i18n } = useTranslation()
  const lang = asLang(i18n.language)

  if (view.kind === 'welcome') return <WelcomeScene />
  if (view.kind === 'overview') return <OverviewScene />
  if (view.kind === 'details') return <DetailsScene />

  const event = findEvent(view.id)
  if (!event) return <OverviewScene />
  if (event.experience === 'blessing') return <GaneshPujanScene event={event} />
  if (event.experience === 'turmeric') return <HaldiScene event={event} />

  // Generic celebration for every other event.
  return (
    <EventScene
      event={event}
      copy={{
        title: pick(event.title, lang),
        lines: [pick(event.blurb, lang)].filter(Boolean),
        cta: t('scenes.generic.cta'),
      }}
    />
  )
}

function Stage() {
  const { view } = useExperience()
  const key = view.kind === 'event' ? `event:${view.id}` : view.kind
  return (
    <div className="app-root">
      <div key={key} className="scene-fade h-full w-full">
        <ViewRouter view={view} />
      </div>
      <ExperienceChrome />
    </div>
  )
}

export default function App() {
  return (
    <LoadingScreen assets={criticalAssets}>
      <ExperienceProvider>
        <Stage />
      </ExperienceProvider>
    </LoadingScreen>
  )
}
