import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useExperience } from '../../experience/ExperienceContext'
import { weddingEvents } from '../../config/weddingEvents'
import { publicUrl } from '../../config/assets'
import { asLang, pick } from '../../lib/localize'
import { INTL_LOCALE } from '../../i18n'
import { TIMEZONE } from '../../data/event'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'
import HorizontalEventTimeline from './HorizontalEventTimeline'
import GaneshBlessing, { type IdolStart } from './GaneshBlessing'
import HaldiCelebration from './HaldiCelebration'
import SangeetNight from './SangeetNight'
import BaaratArrival from './BaaratArrival'
import ShadiCeremony from './ShadiCeremony'

/** Events that open a full-screen ceremony instead of their own screen. */
const CEREMONY_EVENTS = ['ganesh-pujan', 'haldi', 'sangeet', 'baarat', 'shadi'] as const
type CeremonyId = (typeof CEREMONY_EVENTS)[number]

function isCeremony(id: string): id is CeremonyId {
  return (CEREMONY_EVENTS as readonly string[]).includes(id)
}

/** The ceremonies in timeline order. After the gate opens, they play one after another. */
const CEREMONY_ORDER = weddingEvents.map((e) => e.id).filter(isCeremony)
/** Pause between one ceremony closing and the next opening. */
const AUTO_GAP_MS = 1200
/** Time allowed for the timeline's smooth scroll to bring the next event to the middle. */
const TIMELINE_SCROLL_MS = 900

interface Active {
  id: CeremonyId
  key: number
  from: IdolStart | null
}

/**
 * Scene 2: the wedding overview. A blurred venue backdrop, the horizontal timeline,
 * and the details of the selected event. Ganesh Pujan and Haldi open their full-screen ceremonies.
 */
export default function OverviewScene() {
  const { t, i18n } = useTranslation()
  const { enterEvent, show, replay, transitioning, introPending, consumeIntro, setAutoPlaying } = useExperience()
  const lang = asLang(i18n.language)
  const [selectedId, setSelectedId] = useState(weddingEvents[0].id)
  const [active, setActive] = useState<Active | null>(null)
  /** Index in CEREMONY_ORDER of the next ceremony to play automatically, or null when the sequence is off. */
  const [autoNext, setAutoNext] = useState<number | null>(null)
  const selected = weddingEvents.find((e) => e.id === selectedId) ?? weddingEvents[0]

  // The gate has just opened: start the sequence once. Returning to the timeline later does not restart it.
  useEffect(() => {
    if (introPending) {
      consumeIntro()
      setAutoNext(0)
    }
  }, [introPending, consumeIntro])

  // Tell the rest of the screen while the automatic sequence runs, so the top controls and buttons can hide.
  useEffect(() => {
    setAutoPlaying(autoNext !== null)
  }, [autoNext, setAutoPlaying])
  useEffect(() => () => setAutoPlaying(false), [setAutoPlaying])

  // While a ceremony plays, a click or tap anywhere returns to the timeline and stops the automatic sequence.
  useEffect(() => {
    if (!active) return
    const back = () => {
      setAutoNext(null)
      setActive(null)
    }
    window.addEventListener('pointerdown', back)
    return () => window.removeEventListener('pointerdown', back)
  }, [active])

  // Any click or key press on the page stops the automatic sequence. The ceremony already playing finishes on its own.
  useEffect(() => {
    if (autoNext === null) return
    const stop = () => setAutoNext(null)
    window.addEventListener('pointerdown', stop)
    window.addEventListener('keydown', stop)
    return () => {
      window.removeEventListener('pointerdown', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [autoNext])

  // Plays the next ceremony after a short pause, once the previous one has closed. Ganesh waits for its tap.
  useEffect(() => {
    if (autoNext === null || active) return
    if (autoNext >= CEREMONY_ORDER.length) {
      setAutoNext(null)
      return
    }
    const id = CEREMONY_ORDER[autoNext]
    // First the timeline scrolls the event to the middle; then the ceremony opens from its icon's new position.
    let openTimer: number | undefined
    const timer = window.setTimeout(() => {
      setSelectedId(id)
      openTimer = window.setTimeout(() => {
        openCeremony(id)
        setAutoNext(autoNext + 1)
      }, TIMELINE_SCROLL_MS)
    }, AUTO_GAP_MS)
    return () => {
      window.clearTimeout(timer)
      if (openTimer !== undefined) window.clearTimeout(openTimer)
    }
    // openCeremony reads the current active ceremony; the effect re-runs whenever that changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoNext, active])

  /** While the Baarat plays, the overview's own text and buttons are hidden so they cannot show through. */
  const hideForBaarat = active?.id === 'baarat' || active?.id === 'shadi' ? 'invisible' : ''
  /** Enter and the footer buttons hide during the automatic sequence; the timeline icons stay so progress is visible. */
  const hideForAuto = autoNext !== null ? 'invisible' : ''

  const dateText = selected.date
    ? new Intl.DateTimeFormat(INTL_LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TIMEZONE }).format(
        new Date(`${selected.date}T12:00:00+05:30`),
      )
    : t('scenes.meta.tba')
  const timeText = selected.startTime
    ? `${new Intl.DateTimeFormat(INTL_LOCALE[lang], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(
        new Date(Date.UTC(2000, 0, 1, ...(selected.startTime.split(':').map(Number) as [number, number]))),
      )} ${t('scenes.meta.ist')}`
    : t('scenes.meta.tba')

  /** Open a ceremony, starting from the event's icon on screen where there is one. */
  function openCeremony(id: CeremonyId) {
    if (active) return // one ceremony at a time: ignores repeat clicks while one is playing
    const img = document.querySelector<HTMLImageElement>(`[data-event-id="${id}"] img`)
    const r = img?.getBoundingClientRect()
    const from = r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null
    setActive((a) => ({ id, key: (a?.key ?? 0) + 1, from }))
  }

  function onSelectEvent(id: string) {
    // A guest's own tap takes over from the automatic sequence
    setAutoNext(null)
    setSelectedId(id)
    if (isCeremony(id)) openCeremony(id)
  }

  function onEnter() {
    if (isCeremony(selected.id)) {
      openCeremony(selected.id)
    } else {
      enterEvent(selected.id)
    }
  }

  return (
    <section
      aria-labelledby="overview-title"
      className="relative flex h-full w-full flex-col overflow-y-auto overflow-x-hidden overscroll-contain text-cream [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {/* Background: the blurred venue photo, cover-fitted. Already blurred, so no extra blur here. */}
      <div
        aria-hidden="true"
        className="fixed inset-0"
        style={{ backgroundImage: `url(${publicUrl('images/venue-overview.png')})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      {/* Subtle maroon tint for text readability */}
      <div aria-hidden="true" className="fixed inset-0 bg-[#4a0c17]/45" />
      <GoldenParticles color="255,217,122" density={0.7} />
      <FlowerShower variant="ambient" count={8} rose />

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 px-4 pb-6 pt-[calc(env(safe-area-inset-top)+4.25rem)] text-center">
        <header className={hideForBaarat}>
          <h1 id="overview-title" className="font-serif text-[clamp(1.6rem,5.5vmin,2.6rem)] tracking-wide" style={{ color: '#ffe9a8' }}>
            {t('overview.title')}
          </h1>
          <p className="mt-1 text-[clamp(0.85rem,2.4vmin,1rem)] italic text-cream/90">{t('overview.tagline')}</p>
          <p className="mt-2 text-[clamp(0.85rem,2.3vmin,1rem)] font-semibold tracking-wide" style={{ color: '#f5d98a' }}>
            {t('overview.join')}
          </p>
        </header>

        <HorizontalEventTimeline events={weddingEvents} selectedId={selected.id} onSelect={onSelectEvent} />

        {/* Selected event details */}
        <article aria-live="polite" className={`mx-auto w-full max-w-md rounded-2xl border border-gold/50 bg-black/45 p-5 backdrop-blur ${hideForBaarat}`}>
          <h2 className="font-serif text-[clamp(1.2rem,3.8vmin,1.5rem)]" style={{ color: '#ffe9a8' }}>
            {pick(selected.title, lang)}
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-1 text-[clamp(0.85rem,2.3vmin,1rem)] sm:grid-cols-2">
            <div>
              <dt className="sr-only">{t('scenes.meta.date')}</dt>
              <dd>{dateText}</dd>
            </div>
            <div>
              <dt className="sr-only">{t('scenes.meta.time')}</dt>
              <dd>{timeText}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="sr-only">{t('scenes.meta.venue')}</dt>
              <dd>{selected.venue ?? t('scenes.meta.tba')}</dd>
            </div>
          </dl>
          {pick(selected.blurb, lang) && (
            <p className="mt-3 text-[clamp(0.85rem,2.3vmin,0.98rem)] leading-relaxed text-cream/90">{pick(selected.blurb, lang)}</p>
          )}
          <button
            type="button"
            onClick={onEnter}
            disabled={transitioning}
            className={`mt-4 min-h-12 w-full rounded-full px-6 py-3 font-semibold tracking-wide shadow-lg transition-transform active:scale-[0.98] disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${hideForAuto}`}
            style={{ background: '#e0b04a', color: '#2b1a05' }}
          >
            {t('overview.enter')}
          </button>
        </article>

        <footer className={`flex flex-wrap items-center justify-center gap-3 pt-1 ${hideForBaarat} ${hideForAuto}`}>
          <button
            type="button"
            onClick={() => show({ kind: 'details' })}
            disabled={transitioning}
            className="min-h-11 rounded-full border border-gold/70 px-4 text-sm font-semibold text-cream focus-visible:outline-2 focus-visible:outline-gold"
          >
            {t('overview.details')}
          </button>
          <button
            type="button"
            onClick={replay}
            disabled={transitioning}
            className="min-h-11 rounded-full border border-gold/70 px-4 text-sm font-semibold text-cream focus-visible:outline-2 focus-visible:outline-gold"
          >
            {t('nav.replay')}
          </button>
        </footer>
      </div>

      {active?.id === 'ganesh-pujan' && <GaneshBlessing key={active.key} from={active.from} onClose={() => setActive(null)} />}
      {active?.id === 'baarat' && <BaaratArrival key={active.key} from={active.from} onClose={() => setActive(null)} />}
      {active?.id === 'sangeet' && <SangeetNight key={active.key} onClose={() => setActive(null)} />}
      {active?.id === 'shadi' && <ShadiCeremony key={active.key} onClose={() => setActive(null)} />}
      {active?.id === 'haldi' && <HaldiCelebration key={active.key} from={active.from} onClose={() => setActive(null)} />}
    </section>
  )
}
