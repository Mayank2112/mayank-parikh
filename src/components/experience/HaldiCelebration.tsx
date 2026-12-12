import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { useExperience } from '../../experience/ExperienceContext'
import { publicUrl } from '../../config/assets'
import { findEvent } from '../../config/weddingEvents'
import { haldiCelebration } from '../../config/celebrations'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { asLang } from '../../lib/localize'
import { INTL_LOCALE } from '../../i18n'
import { TIMEZONE } from '../../data/event'
import GoldenParticles from './GoldenParticles'
import type { IdolStart } from './GaneshBlessing'

interface Props {
  /** Where the Haldi icon sits on the timeline, so the bowl can grow out of it. */
  from: IdolStart | null
  onClose: () => void
  onReplay: () => void
}

const FLOWER_COUNT = 26
/** All supplied splash SVGs, used in rotation so no two neighbouring splashes match. */
const SPLASH_IMAGES = haldiCelebration.bursts
/** Splashes around the screen, in % of the screen, kept clear of the bowl in the centre. */
const BURST_SPOTS: [number, number][] = [
  [10, 20],
  [88, 16],
  [50, 9],
  [8, 46],
  [92, 46],
  [14, 76],
  [86, 76],
  [50, 90],
  [30, 88],
]
/** The bowl's native aspect ratio (haldi.png is 330 × 268). */
const BOWL_RATIO = 268 / 330

interface Bloom {
  left: number
  size: number
  delay: number
  dur: number
  spin: number
  sway: number
  drift: number
}

/** Each bloom gets its own size, starting point, fall time, spin and sideways drift, so the shower never repeats. */
function buildBlooms(): Bloom[] {
  return Array.from({ length: FLOWER_COUNT }, () => ({
    left: Math.random() * 100,
    size: 36 + Math.random() * 64,
    delay: Math.random() * 2.4,
    dur: 3.2 + Math.random() * 1.6,
    spin: (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 300),
    sway: 14 + Math.random() * 40,
    drift: (Math.random() - 0.5) * 80,
  }))
}

interface Burst {
  left: number
  top: number
  size: number
  rot: number
  flip: number
}

/** Four extra splashes that burst across the screen after the bowl's splash. Positions are spread out, with a little jitter. */
function buildBursts(): Burst[] {
  return BURST_SPOTS.map(([x, y]) => ({
    left: x + (Math.random() - 0.5) * 6,
    top: y + (Math.random() - 0.5) * 6,
    size: Math.min(window.innerWidth * 0.5, 220) + Math.random() * 40,
    rot: (Math.random() - 0.5) * 60,
    flip: Math.random() < 0.5 ? -1 : 1,
  }))
}

/**
 * Haldi ceremony, opened from the timeline's Haldi icon. Sequence:
 *  1. Timeline fades back and the Haldi icon glows.
 *  2. The two curtains slide in from the left and right edges, then open outward.
 *  3. The icon moves to the centre and grows into the brass bowl.
 *  4. The turmeric splash rises from inside the bowl, with a flash.
 *  5. Marigolds shower from the top with different sizes, spins and falling paths.
 *  6. Final text, date, time and venue, and "Continue to celebrations".
 * Skip jumps to the final state. Replay remounts the overlay. Reduced motion shows the end state directly.
 */
export default function HaldiCelebration({ from, onClose, onReplay }: Props) {
  const { t, i18n } = useTranslation()
  const reduced = useReducedMotion()
  const { setTrackOverride } = useExperience()
  const [final, setFinal] = useState(false)
  const [blooms] = useState(buildBlooms)
  const [bursts] = useState(buildBursts)

  const root = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const spot = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLDivElement>(null)
  const splash = useRef<HTMLImageElement>(null)
  const flash = useRef<HTMLDivElement>(null)
  const curtainL = useRef<HTMLImageElement>(null)
  const curtainR = useRef<HTMLImageElement>(null)
  const finalBox = useRef<HTMLDivElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const closing = useRef(false)

  // Dhol plays for the whole ceremony.
  useEffect(() => {
    setTrackOverride('haldi')
    return () => setTrackOverride(null)
  }, [setTrackOverride])

  // Main sequence. Runs once per mount; the parent remounts it for replay.
  useEffect(() => {
    const el = root.current
    const heroEl = hero.current
    const bg = backdrop.current
    const spotEl = spot.current
    const flashEl = flash.current
    const splashEl = splash.current
    const left = curtainL.current
    const right = curtainR.current
    if (!el || !heroEl || !bg || !spotEl || !flashEl || !splashEl || !left || !right) return

    const vw = window.innerWidth
    const vh = window.innerHeight
    const W = Math.min(vw * 0.72, 340)
    const H = W * BOWL_RATIO
    const target = { left: (vw - W) / 2, top: vh * 0.4 - H / 2, width: W, height: H }
    const start = from
      ? { left: from.left, top: from.top, width: from.width, height: from.height }
      : { left: vw / 2 - 40, top: vh / 2 - 40, width: 80, height: 80 }

    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]')).filter((n) => n.dataset.eventId !== 'haldi')
    const originalIcon = document.querySelector<HTMLElement>('[data-event-id="haldi"] img')
    const iconTargets = originalIcon ? [originalIcon] : []
    const restoreTimeline = () => {
      gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
      if (originalIcon) gsap.set(originalIcon, { clearProps: 'opacity,filter' })
    }

    gsap.set(heroEl, start)
    // The splash sits inside the bowl, centred on its opening, and starts hidden.
    gsap.set(splashEl, { xPercent: -50, yPercent: -50, scale: 0, opacity: 0 })

    if (reduced) {
      gsap.set(heroEl, target)
      gsap.set(splashEl, { scale: 1, opacity: 1, yPercent: -55 })
      gsap.set([bg, spotEl], { opacity: 1 })
      gsap.set([left, right], { xPercent: 0 })
      setFinal(true)
      return () => restoreTimeline()
    }

    const tl = gsap.timeline()
    tlRef.current = tl
    const bloomEls = Array.from(el.querySelectorAll<HTMLElement>('[data-bloom]'))
    const burstEls = Array.from(el.querySelectorAll<HTMLElement>('[data-burst]'))

    tl
      // 1. Timeline fades back, Haldi icon glows
      .to(bg, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0)
      .to(others, { opacity: 0.25, duration: 0.9, ease: 'power2.out' }, 0)
      .to(iconTargets, { filter: 'drop-shadow(0 0 22px rgba(255,215,90,1)) drop-shadow(0 0 40px rgba(255,190,40,0.7))', duration: 0.7, ease: 'power2.out' }, 0.1)
      .set(iconTargets, { opacity: 0 }, 0.95)
      // 2. Curtains slide in from opposite edges, then open outward
      .fromTo(left, { xPercent: -100 }, { xPercent: 0, duration: 1.3, ease: 'power3.inOut' }, 0.9)
      .fromTo(right, { xPercent: 100 }, { xPercent: 0, duration: 1.3, ease: 'power3.inOut' }, 0.9)
      .to(left, { xPercent: -28, rotation: -2, duration: 1.4, ease: 'power2.inOut' }, 2.5)
      .to(right, { xPercent: 28, rotation: 2, duration: 1.4, ease: 'power2.inOut' }, 2.5)
      // 3. Icon moves to the centre and grows into the bowl
      .to(heroEl, { ...target, duration: 1.5, ease: 'power3.inOut' }, 2.6)
      .to(spotEl, { opacity: 1, duration: 1.2, ease: 'sine.out' }, 3.0)
      // 4. Bowl vibrates, then the turmeric splash rises from inside it
      .to(heroEl, { rotation: 1.4, duration: 0.07, yoyo: true, repeat: 7, ease: 'sine.inOut' }, 3.9)
      .set(heroEl, { rotation: 0 }, 4.5)
      // The splash is revealed from the bottom edge, so it looks like it rises out of the opening
      .fromTo(
        splashEl,
        { scale: 0.5, opacity: 0, yPercent: -20, clipPath: 'inset(100% 0% 0% 0%)' },
        { scale: 1.05, opacity: 1, yPercent: -55, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.out' },
        4.2,
      )
      .to(splashEl, { scale: 1, duration: 1.0, ease: 'sine.inOut' }, 5.5)
      .fromTo(flashEl, { opacity: 0.85 }, { opacity: 0, duration: 1.2, ease: 'power2.out' }, 4.2)
    // 5. Marigold shower: every bloom has its own start, speed, spin and sideways path
    bloomEls.forEach((b, i) => {
      const data = blooms[i]
      if (!data) return
      const pos = 4.6 + data.delay
      tl.fromTo(b, { y: '-25vh', rotation: 0 }, { y: '115vh', rotation: data.spin, duration: data.dur, ease: 'none' }, pos)
      tl.to(b, { x: `+=${data.sway}`, duration: 1.1, yoyo: true, repeat: Math.ceil(data.dur / 1.1), ease: 'sine.inOut' }, pos)
    })
    // Four more splashes burst across the screen, one after another, and stay until the end
    burstEls.forEach((b, i) => {
      const pos = 5.6 + i * 0.5
      tl.fromTo(b, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 0.95, duration: 0.6, ease: 'power3.out' }, pos)
    })
    // All splashes are removed together. The bowl splash finishes last.
    // Last burst starts at 5.6 + (n-1) × 0.5 and finishes about 0.6 s later; removal waits for that.
    const removeAt = 5.6 + (BURST_SPOTS.length - 1) * 0.5 + 1.0
    tl.to(burstEls, { opacity: 0, duration: 1.0, ease: 'power1.inOut' }, removeAt)
    tl.to(splashEl, { opacity: 0, duration: 1.3, ease: 'power1.inOut' }, removeAt)
    // 6. The end of the sequence shows the final text
    tl.call(() => setFinal(true))

    return () => {
      tl.kill()
      tlRef.current = null
      restoreTimeline()
    }
    // The sequence depends on the start position and reduced-motion; the other values are fixed on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  // Final text rises in, and the bowl moves up and shrinks to make room for it.
  useEffect(() => {
    if (!final) return
    const box = finalBox.current
    if (box) gsap.fromTo(box, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' })
    if (hero.current && !reduced) {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const w = Math.min(vw * 0.72, 340) * 0.7
      gsap.to(hero.current, { left: (vw - w) / 2, top: vh * 0.14, width: w, height: w * BOWL_RATIO, duration: 1.1, ease: 'power2.inOut' })
    }
  }, [final, reduced])

  // After the final text has been shown, return to the timeline by default. No button needed.
  useEffect(() => {
    if (!final) return
    const id = window.setTimeout(close, reduced ? 1500 : 3500)
    return () => window.clearTimeout(id)
    // close is recreated each render; the timer only needs to start once per final stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [final, reduced])

  function skip() {
    tlRef.current?.progress(1, true)
    setFinal(true)
  }

  function close() {
    if (closing.current) return
    closing.current = true
    tlRef.current?.kill()
    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]'))
    gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
    if (reduced || !root.current) {
      onClose()
      return
    }
    gsap.to(root.current, { opacity: 0, duration: 0.9, ease: 'power2.in', onComplete: onClose })
  }

  const { dateText, timeText, venue } = useHaldiDetails(i18n.language, t)

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-labelledby="haldi-title" className="fixed inset-0 z-[45] overflow-hidden bg-transparent text-cream">
      {/* Blurred royal backdrop, fades in over the timeline */}
      <div
        ref={backdrop}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0"
        style={{
          // Same background as the timeline: the venue photo, cover-fitted, with the same maroon tint and no extra blur
          backgroundImage: `linear-gradient(rgba(74,12,23,0.45), rgba(74,12,23,0.45)), url(${publicUrl('images/venue-overview.png')})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div ref={spot} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0" style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,226,122,0.55) 0%, rgba(255,190,40,0.15) 32%, rgba(35,4,9,0) 60%)' }} />
      <GoldenParticles color="255,217,122" density={0.8} />
      <div ref={flash} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3] opacity-0" style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(255,250,200,0.85) 0%, rgba(255,205,60,0.4) 35%, rgba(255,160,0,0) 70%)' }} />

      {/* Haldi bowl: the timeline icon grows into the centre, and the turmeric splash rises from inside it */}
      <div ref={hero} className="pointer-events-none absolute z-[4]" style={{ left: 0, top: 0, width: 80, height: 80 }}>
        <img src={publicUrl(haldiCelebration.setup)} alt="" draggable={false} decoding="async" className="relative h-full w-full select-none object-contain" style={{ filter: 'drop-shadow(0 0 26px rgba(255,211,77,0.7))' }} />
        {!reduced && (
          <img
            ref={splash}
            src={publicUrl(haldiCelebration.splash)}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="pointer-events-none absolute select-none"
            style={{ left: '50%', top: '42%', width: '150%', height: 'auto', transformOrigin: '50% 85%' }}
          />
        )}
      </div>

      {/* Extra splashes across the screen, after the bowl's splash */}
      {!reduced &&
        bursts.map((b, i) => (
          <img
            key={i}
            data-burst
            src={publicUrl(SPLASH_IMAGES[i % SPLASH_IMAGES.length])}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="pointer-events-none absolute z-[4] select-none"
            style={{
              left: `${b.left}%`,
              top: `${b.top}%`,
              width: b.size,
              height: 'auto',
              opacity: 0,
              transform: `translate(-50%, -50%) rotate(${b.rot}deg) scaleX(${b.flip})`,
            }}
          />
        ))}

      {/* Silk curtains: slide in from the left and right edges, then open outward */}
      <img
        ref={curtainL}
        src={publicUrl(haldiCelebration.curtainLeft)}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute left-0 top-0 z-[5] h-full w-auto max-w-[34vw] select-none"
        style={{ transformOrigin: 'top left' }}
      />
      <img
        ref={curtainR}
        src={publicUrl(haldiCelebration.curtainRight)}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute right-0 top-0 z-[5] h-full w-auto max-w-[34vw] select-none"
        style={{ transformOrigin: 'top right' }}
      />

      {/* Marigold shower: clones of the supplied flower, each with its own size, spin and path */}
      {!reduced && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6] overflow-hidden">
          {blooms.map((b, i) => (
            <img
              key={i}
              data-bloom
              src={publicUrl(haldiCelebration.flower)}
              alt=""
              draggable={false}
              decoding="async"
              className="absolute top-0 select-none"
              style={{ left: `${b.left}%`, width: b.size, height: b.size, marginLeft: -b.size / 2, transform: 'translateY(-25vh)' }}
            />
          ))}
        </div>
      )}

      {/* Skip / close */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
        {!final ? (
          <button type="button" onClick={skip} className="min-h-11 rounded-full border border-gold/60 bg-black/40 px-4 text-sm text-cream focus-visible:outline-2 focus-visible:outline-gold">
            {t('haldi.skip')}
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={close} aria-label={t('haldi.close')} className="flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 px-3 text-cream focus-visible:outline-2 focus-visible:outline-gold">
          ✕
        </button>
      </div>

      {/* Final text */}
      {final && (
        <div ref={finalBox} className="absolute inset-x-0 bottom-0 z-[8] flex flex-col items-center gap-3 bg-gradient-to-t from-[#230409]/95 via-[#230409]/75 to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-24 text-center">
          <h2 id="haldi-title" className="font-serif text-[clamp(1.7rem,6vmin,2.8rem)] tracking-wide" style={{ color: '#ffe9a8' }}>
            {t('haldi.title')}
          </h2>
          <p className="text-[clamp(0.95rem,2.8vmin,1.15rem)] font-semibold">{t('haldi.line1')}</p>
          <p className="text-[clamp(0.9rem,2.5vmin,1.05rem)] text-cream/90">{t('haldi.line2')}</p>
          <dl className="mt-1 grid grid-cols-1 gap-1 text-[clamp(0.85rem,2.3vmin,1rem)]">
            <div>
              <dt className="sr-only">{t('scenes.meta.date')}</dt>
              <dd>{dateText}</dd>
            </div>
            <div>
              <dt className="sr-only">{t('scenes.meta.time')}</dt>
              <dd>{timeText}</dd>
            </div>
            <div>
              <dt className="sr-only">{t('scenes.meta.venue')}</dt>
              <dd>{venue}</dd>
            </div>
          </dl>
          <button type="button" onClick={onReplay} className="min-h-11 text-sm underline underline-offset-4 text-cream/90 focus-visible:outline-2 focus-visible:outline-gold">
            {t('haldi.replay')}
          </button>
        </div>
      )}
    </div>
  )
}

/** Date, time and venue of the Haldi event, formatted for the current language. */
function useHaldiDetails(languageCode: string, t: (key: string) => string) {
  const lang = asLang(languageCode)
  const event = findEvent('haldi')
  const dateText = event?.date
    ? new Intl.DateTimeFormat(INTL_LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TIMEZONE }).format(
        new Date(`${event.date}T12:00:00+05:30`),
      )
    : t('scenes.meta.tba')
  const timeText = event?.startTime
    ? `${new Intl.DateTimeFormat(INTL_LOCALE[lang], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(
        new Date(Date.UTC(2000, 0, 1, ...(event.startTime.split(':').map(Number) as [number, number]))),
      )} ${t('scenes.meta.ist')}`
    : t('scenes.meta.tba')
  const venue = event?.venue ?? t('scenes.meta.tba')
  return { dateText, timeText, venue }
}
