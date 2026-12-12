import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { useExperience } from '../../experience/ExperienceContext'
import { themes } from '../../config/themes'
import { templeBellsSrc } from '../../config/audio'
import { toEventItem, type WeddingEvent } from '../../config/weddingEvents'
import { audio } from '../../audio/audioEngine'
import { asLang, pick } from '../../lib/localize'
import { INTL_LOCALE } from '../../i18n'
import { buildIcs, downloadIcs } from '../../lib/ics'
import { TIMEZONE } from '../../data/event'
import MediaLayer from './MediaLayer'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'
import Garland from './Garland'
import TurmericSplash from './TurmericSplash'

export interface SceneCopy {
  eyebrow?: string
  title: string
  lines: string[]
  cta: string
}

interface Props {
  event: WeddingEvent
  copy: SceneCopy
}

/** Lotus with a golden aura. Used when no Ganesh image is supplied. */
function LotusFallback({ point }: { point: { x: number; y: number } }) {
  return (
    <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 42%, #5a1a10 0%, #2a0a0b 70%)' }}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${point.x}%`, top: `${point.y}%` }}>
        <defs>
          <radialGradient id="aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.9" />
            <stop offset="60%" stopColor="#f2b233" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#f2b233" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="petal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffd98a" />
            <stop offset="100%" stopColor="#c9801c" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="100" fill="url(#aura)" />
        {[-60, -30, 0, 30, 60].map((deg) => (
          <ellipse key={deg} cx="100" cy="72" rx="16" ry="48" fill="url(#petal)" opacity="0.9" transform={`rotate(${deg} 100 100)`} />
        ))}
        <circle cx="100" cy="100" r="14" fill="#fff3c4" />
      </svg>
    </div>
  )
}

/** Brass turmeric bowl drawn in SVG. Shared by the event scene and the Haldi ceremony. */
export function BrassBowl() {
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true" className="h-full w-full">
      <defs>
        <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe08a" />
          <stop offset="55%" stopColor="#c98a1a" />
          <stop offset="100%" stopColor="#6b4308" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="26" rx="100" ry="18" fill="#f7b500" stroke="#8a5a14" strokeWidth="3" />
      <ellipse cx="120" cy="24" rx="84" ry="11" fill="#ffd84a" />
      <path d="M20 30 Q20 130 120 140 Q220 130 220 30 Z" fill="url(#brass)" stroke="#6b4308" strokeWidth="3" />
      <path d="M40 60 Q120 80 200 60" fill="none" stroke="#fff0b3" strokeOpacity="0.5" strokeWidth="2" />
    </svg>
  )
}

function formatTime(time: string, lang: ReturnType<typeof asLang>) {
  const [h, m] = time.split(':').map(Number)
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(
    new Date(Date.UTC(2000, 0, 1, h, m)),
  )
}

function formatDate(date: string, lang: ReturnType<typeof asLang>) {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: TIMEZONE }).format(
    new Date(`${date}T12:00:00+05:30`),
  )
}

/**
 * Shared layout for every event scene. Behaviour is chosen by `event.experience`:
 *  - blessing:    hand glow → radiant light → flower shower → Om → the timeline
 *  - turmeric:    bowl appears → turmeric splash → marigold burst → the timeline
 *  - celebration: marigold burst → the timeline
 */
export default function EventScene({ event, copy }: Props) {
  const { t, i18n } = useTranslation()
  const lang = asLang(i18n.language)
  const { backToOverview, start, transitioning, reducedMotion } = useExperience()
  const theme = themes[event.theme]
  const point = event.media?.blessingPoint ?? { x: 50, y: 45 }

  const glowRef = useRef<HTMLDivElement>(null)
  const lightRef = useRef<HTMLDivElement>(null)
  const omRef = useRef<HTMLDivElement>(null)
  const bowlRef = useRef<HTMLDivElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const [burst, setBurst] = useState(0)
  const [splash, setSplash] = useState(0)
  const [busy, setBusy] = useState(false)

  useEffect(() => () => {
    tlRef.current?.kill()
  }, [])

  function onTap() {
    if (busy || transitioning) return
    start()
    setBusy(true)
    if (reducedMotion) {
      if (event.experience === 'blessing') backToOverview()
      return
    }

    const tl = gsap.timeline()
    tlRef.current = tl

    if (event.experience === 'blessing') {
      tl.to(glowRef.current, { opacity: 1, scale: 1.7, duration: 0.8, ease: 'power2.out' })
        .to(lightRef.current, { opacity: 0.8, scale: 2.4, duration: 1.6, ease: 'power2.out' }, 0.3)
        .call(() => {
          setBurst((b) => b + 1)
          audio.playSfx(templeBellsSrc)
        }, [], 0.6)
        .fromTo(omRef.current, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.4)' }, 1.4)
        .to(omRef.current, { opacity: 0, duration: 0.8, ease: 'power1.in' }, 3.2)
        .call(() => backToOverview(), [], 4.0)
    } else if (event.experience === 'turmeric') {
      tl.call(() => {
        setSplash((s) => s + 1)
        setBurst((b) => b + 1)
      }, [], 0)
        .fromTo(bowlRef.current, { opacity: 0, y: 30, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'back.out(1.2)' }, 0.2)

    } else {
      tl.call(() => setBurst((b) => b + 1), [], 0)
    }
  }

  const scheduled = event.date && event.startTime
  const item = toEventItem(event)

  function onAddToCalendar() {
    if (!item) return
    const ics = buildIcs({
      event: item,
      lang,
      location: event.venue ?? '',
    })
    downloadIcs(`${event.id}.ics`, ics)
  }

  const fallback =
    event.experience === 'blessing' ? (
      <LotusFallback point={point} />
    ) : (
      <div className="absolute inset-0" style={{ background: theme.background }} />
    )

  return (
    <section
      aria-labelledby={`${event.id}-title`}
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: theme.background, color: theme.text }}
    >
      <MediaLayer
        image={event.media?.image}
        video={event.media?.video}
        alt={pick(event.title, lang)}
        fallback={fallback}
        focus={`${point.x}% ${point.y}%`}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/10 to-black/70" aria-hidden="true" />
      <GoldenParticles color={theme.particle} density={0.8} />

      {/* Canopy garland hangs from the very top, behind the header text */}
      {event.experience === 'turmeric' && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] pt-[env(safe-area-inset-top)] opacity-90">
          <Garland blooms={13} />
        </div>
      )}

      {/* Blessing point: a golden glow that marks where Ganesha's blessing falls */}
      {event.experience === 'blessing' && (
        <>
          <div
            ref={glowRef}
            aria-hidden="true"
            className="pointer-events-none absolute z-[6] h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40"
            style={{ left: `${point.x}%`, top: `${point.y}%`, background: 'radial-gradient(circle, #fff6c8 0%, #ffc94d 40%, rgba(255,201,77,0) 70%)' }}
          />
          <div
            ref={lightRef}
            aria-hidden="true"
            className="pointer-events-none absolute z-[6] h-[120vmax] w-[120vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
            style={{ left: `${point.x}%`, top: `${point.y}%`, background: 'radial-gradient(circle, #fffbe6 0%, #ffd34d 22%, rgba(255,211,77,0) 60%)', transform: 'scale(0.2)' }}
          />
          <div
            ref={omRef}
            aria-hidden="true"
            className="pointer-events-none absolute z-[7] -translate-x-1/2 -translate-y-1/2 font-serif text-7xl opacity-0 sm:text-8xl"
            style={{ left: '50%', top: '38%', color: '#fff3c4', textShadow: '0 0 24px #ffd34d' }}
          >
            ॐ
          </div>
        </>
      )}

      {/* Haldi bowl */}
      {event.experience === 'turmeric' && (
        <div
          ref={bowlRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[40%] z-[6] h-[16vh] w-[min(60vw,260px)] -translate-x-1/2 -translate-y-1/2 opacity-0"
        >
          <BrassBowl />
        </div>
      )}
      {event.experience === 'turmeric' && <TurmericSplash triggerKey={splash} />}

      <FlowerShower burstKey={burst} variant="burst" count={event.experience === 'turmeric' ? 48 : 36} rose={event.experience === 'blessing'} />

      <div className="relative z-10 flex h-full flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+6rem)] pt-[calc(env(safe-area-inset-top)+4.5rem)] text-center">
        <header className="mx-auto max-w-xl">
          {copy.eyebrow && (
            <p className="font-serif text-[clamp(0.95rem,2.6vmin,1.25rem)]" style={{ color: theme.muted }}>
              {copy.eyebrow}
            </p>
          )}
          <h2 id={`${event.id}-title`} className="mt-2 font-serif text-[clamp(1.9rem,6.5vmin,3.4rem)] leading-tight tracking-wide" style={{ color: theme.text }}>
            {copy.title}
          </h2>
          {copy.lines.map((line) => (
            <p key={line} className="mt-2 text-[clamp(0.95rem,2.8vmin,1.2rem)] leading-relaxed" style={{ color: theme.muted }}>
              {line}
            </p>
          ))}
        </header>

        <div className="flex-1" />

        <footer className="mx-auto w-full max-w-md space-y-4">
          <dl className="grid grid-cols-1 gap-1 text-[clamp(0.85rem,2.3vmin,1rem)] sm:grid-cols-2" style={{ color: theme.text }}>
            <div>
              <dt className="sr-only">{t('scenes.meta.date')}</dt>
              <dd>{scheduled ? formatDate(event.date!, lang) : t('scenes.meta.tba')}</dd>
            </div>
            <div>
              <dt className="sr-only">{t('scenes.meta.time')}</dt>
              <dd>
                {event.startTime ? `${formatTime(event.startTime, lang)} ${t('scenes.meta.ist')}` : t('scenes.meta.tba')}
              </dd>
            </div>
            {event.venue && (
              <div className="sm:col-span-2">
                <dt className="sr-only">{t('scenes.meta.venue')}</dt>
                <dd>{event.venue}</dd>
              </div>
            )}
          </dl>

          <button
            type="button"
            onClick={onTap}
            disabled={busy || transitioning}
            className="min-h-12 w-full rounded-full px-6 py-3 font-semibold tracking-wide shadow-lg transition-transform active:scale-[0.98] disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ background: theme.accent, color: theme.ctaText }}
          >
            {copy.cta}
          </button>

          <button
            type="button"
            onClick={backToOverview}
            disabled={transitioning}
            className="min-h-11 w-full rounded-full border border-current/60 px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ color: theme.text }}
          >
            {t('scenes.back')}
          </button>

          {item && (
            <button
              type="button"
              onClick={onAddToCalendar}
              className="min-h-11 text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ color: theme.muted }}
            >
              {t('scenes.meta.addToCalendar')}
            </button>
          )}
        </footer>
      </div>
    </section>
  )
}
