import { useTranslation } from 'react-i18next'
import type { WeddingEvent } from '../../config/weddingEvents'
import EventScene from './EventScene'

/** Ganesh Pujan: divine blessing scene. Copy comes from i18n; behaviour from event.experience. */
export default function GaneshPujanScene({ event }: { event: WeddingEvent }) {
  const { t } = useTranslation()
  return (
    <EventScene
      event={event}
      copy={{
        eyebrow: t('scenes.ganesh.shlok'),
        title: t('scenes.ganesh.title'),
        lines: [t('scenes.ganesh.eyebrow'), t('scenes.ganesh.line')],
        cta: t('scenes.ganesh.cta'),
      }}
    />
  )
}
