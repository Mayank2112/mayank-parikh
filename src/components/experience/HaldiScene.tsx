import { useTranslation } from 'react-i18next'
import type { WeddingEvent } from '../../config/weddingEvents'
import EventScene from './EventScene'

/** Haldi: cheerful turmeric celebration. Copy comes from i18n; behaviour from event.experience. */
export default function HaldiScene({ event }: { event: WeddingEvent }) {
  const { t } = useTranslation()
  return (
    <EventScene
      event={event}
      copy={{
        title: t('scenes.haldi.title'),
        lines: [t('scenes.haldi.line1'), t('scenes.haldi.line2')],
        cta: t('scenes.haldi.cta'),
      }}
    />
  )
}
