import { useTranslation } from 'react-i18next'
import type { WeddingEvent } from '../../config/weddingEvents'
import { publicUrl } from '../../config/assets'
import { asLang, pick } from '../../lib/localize'
import { INTL_LOCALE } from '../../i18n'
import { TIMEZONE } from '../../data/event'

interface Props {
  event: WeddingEvent
  active: boolean
  onSelect: (id: string) => void
}

/**
 * One event on the timeline: a free-standing gold artwork (transparent background,
 * no card), floating gently, with a glow when selected. Keyboard and screen-reader friendly.
 */
export default function EventTimelineCard({ event, active, onSelect }: Props) {
  const { t, i18n } = useTranslation()
  const lang = asLang(i18n.language)
  const name = pick(event.title, lang)

  const dateLabel = event.date
    ? new Intl.DateTimeFormat(INTL_LOCALE[lang], { day: 'numeric', month: 'short', timeZone: TIMEZONE }).format(new Date(`${event.date}T12:00:00+05:30`))
    : t('scenes.meta.tba')
  const timeLabel = event.startTime
    ? new Intl.DateTimeFormat(INTL_LOCALE[lang], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(
        new Date(Date.UTC(2000, 0, 1, ...(event.startTime.split(':').map(Number) as [number, number]))),
      )
    : null

  return (
    <button
      type="button"
      onClick={() => onSelect(event.id)}
      aria-pressed={active}
      aria-label={`${name}, ${dateLabel}${timeLabel ? `, ${timeLabel}` : ''}`}
      data-event-id={event.id}
      className={`group flex w-full flex-col items-center gap-1 rounded-xl text-center transition-opacity duration-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold ${
        active ? 'opacity-100' : 'opacity-75 hover:opacity-100'
      }`}
    >
      <span className={`relative block h-[clamp(120px,22dvh,180px)] w-[clamp(120px,30vw,180px)] ${active ? 'icon-active' : ''} ${active && event.id === 'shadi' ? 'icon-shadi-active' : ''}`}>
        {event.icon === 'ganesh' && (
          <>
            <span aria-hidden="true" className="ganesh-aura absolute inset-[-8%] rounded-full" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} aria-hidden="true" className="ganesh-spark" style={{ left: `${20 + i * 12}%`, animationDelay: `${i * 0.35}s` }} />
            ))}
          </>
        )}
        <img
          src={publicUrl(`icons/events/${event.icon}.png`)}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          className="icon-float h-full w-full select-none object-contain"
        />
      </span>
      <span className="font-serif text-[clamp(0.95rem,2.8vmin,1.15rem)] leading-tight" style={{ color: '#ffe9a8' }}>
        {name}
      </span>
      {event.icon === 'ganesh' && (
        <span className={`ganesh-hint text-xs font-semibold text-[#ffe9a8] ${active ? 'is-visible' : ''}`}>{t('overview.ganeshHint')}</span>
      )}
      <span className="text-xs text-cream/90">
        {dateLabel}
        {timeLabel ? ` · ${timeLabel}` : ''}
      </span>
    </button>
  )
}
