import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { useExperience } from '../../experience/ExperienceContext'
import { publicUrl } from '../../config/assets'
import { sangeetAssets } from '../../config/celebrations'
import { findEvent } from '../../config/weddingEvents'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { asLang } from '../../lib/localize'
import { INTL_LOCALE } from '../../i18n'
import { TIMEZONE } from '../../data/event'
import GoldenParticles from './GoldenParticles'

interface Props {
  onClose: () => void
}

type Stage = 'intro' | 'reveal' | 'celebrating' | 'done'

/** Fixture lens colours in order: purple, magenta, blue, warm gold. */
const LENS_COLORS = ['#8a2be2', '#f72585', '#4cc9f0', '#ffd166']
/** Horizontal positions of the four fixtures, in % of the screen. Equal spacing. */
const FIXTURE_X = [14, 38.67, 61.33, 86]
const NOTE_COUNT = 10
const BURST_NOTE_COUNT = 12
const CONFETTI_COUNT = 40
const NOTE_COLORS = ['#e0b04a', '#ffd166', '#ff8fd8', '#c77dff']
const CONFETTI_COLORS = ['#e0b04a', '#ffd166', '#b5179e', '#f72585', '#c77dff']

function rnd(min: number, max: number) {
  return min + Math.random() * (max - min)
}

/** Musical note drawn as SVG (head and stem). Not a text glyph or emoji. */
function Note({ size, color }: { size: number; color: string }) {
  return (
    <svg viewBox="0 0 24 32" width={size} height={size * 1.33} aria-hidden="true" style={{ filter: `drop-shadow(0 0 6px ${color})` }}>
      <ellipse cx="7" cy="26" rx="5" ry="4" fill={color} />
      <rect x="11" y="4" width="2.2" height="22" fill={color} />
      <path d="M13 4 C18 7 19 11 17 16 C21 12 21 9 13 4 Z" fill={color} />
    </svg>
  )
}

/** Moving-head stage light drawn as SVG: a yoke, a housing and a glowing lens. */
function MovingHead({ color, id }: { color: string; id: string }) {
  return (
    <svg viewBox="0 0 100 130" width="100%" height="100%" aria-hidden="true" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={`housing-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2a2233" />
          <stop offset="0.5" stopColor="#8a8497" />
          <stop offset="1" stopColor="#2a2233" />
        </linearGradient>
        <radialGradient id={`lens-${id}`} cx="40%" cy="35%" r="65%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor={color} />
          <stop offset="1" stopColor="#14081f" />
        </radialGradient>
      </defs>
      {/* Yoke: the U-shaped bracket the head pivots in */}
      <path d="M22 40 L22 78 M78 40 L78 78 M22 78 L78 78" stroke="#c9b26a" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* Base mount */}
      <rect x="38" y="78" width="24" height="10" rx="2" fill={`url(#housing-${id})`} />
      {/* Housing */}
      <rect x="26" y="8" width="48" height="36" rx="8" fill={`url(#housing-${id})`} stroke="#c9b26a" strokeWidth="1.5" />
      {/* Lens */}
      <circle cx="50" cy="26" r="11" fill={`url(#lens-${id})`} stroke="#e0b04a" strokeWidth="1.5" />
      <circle cx="50" cy="26" r="4" fill="#ffffff" opacity="0.8" />
    </svg>
  )
}

/**
 * Sangeet Night, opened from the timeline's Sangeet icon. The venue background stays as it is. Sequence:
 *  1. The background dims from the top with a purple tint, and the other icons fade.
 *  2. Four moving-head lights drop in one by one, in a row, then switch on in turn. Their beams sweep.
 *  3. A golden microphone rises to the centre under a golden spotlight.
 *  4. The male performer slides in from the left, and the female performer from the right.
 *  5. Both sway to the rhythm. Notes and gold particles float. The title and details appear.
 *  6. "Let's celebrate" speeds up the lights, bursts gold confetti and notes, and makes both performers celebrate.
 * Skip jumps to the reveal. Replay remounts the overlay. Reduced motion shows the end state directly.
 */
export default function SangeetNight({ onClose }: Props) {
  const { t, i18n } = useTranslation()
  const reduced = useReducedMotion()
  const { setTrackOverride, autoPlaying } = useExperience()
  const [stage, setStage] = useState<Stage>('intro')
  const [confetti] = useState(() =>
    Array.from({ length: CONFETTI_COUNT }, () => ({
      size: rnd(7, 13),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      bx: rnd(-0.45, 0.45),
      by: rnd(-0.45, 0.45),
    })),
  )

  const root = useRef<HTMLDivElement>(null)
  const dim = useRef<HTMLDivElement>(null)
  const fixtures = useRef<(HTMLDivElement | null)[]>([])
  const lenses = useRef<(HTMLDivElement | null)[]>([])
  const beams = useRef<(HTMLDivElement | null)[]>([])
  const mic = useRef<HTMLDivElement>(null)
  const micGlow = useRef<HTMLDivElement>(null)
  const male = useRef<HTMLDivElement>(null)
  const female = useRef<HTMLDivElement>(null)
  const pulse = useRef<HTMLDivElement>(null)
  const textBox = useRef<HTMLDivElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const loops = useRef<gsap.core.Tween[]>([])
  const busy = useRef(false)
  const closing = useRef(false)

  // Festive track plays for the whole night.
  useEffect(() => {
    setTrackOverride('celebration')
    return () => setTrackOverride(null)
  }, [setTrackOverride])

  // Main sequence. Runs once per mount; the parent remounts it for replay.
  useEffect(() => {
    const el = root.current
    const dimEl = dim.current
    const micEl = mic.current
    const glowEl = micGlow.current
    const maleEl = male.current
    const femaleEl = female.current
    const pulseEl = pulse.current
    const fx = fixtures.current.filter((n): n is HTMLDivElement => !!n)
    const lx = lenses.current.filter((n): n is HTMLDivElement => !!n)
    const bm = beams.current.filter((n): n is HTMLDivElement => !!n)
    if (!el || !dimEl || !micEl || !glowEl || !maleEl || !femaleEl || !pulseEl || fx.length !== 4 || lx.length !== 4 || bm.length !== 4) return

    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]')).filter((n) => n.dataset.eventId !== 'sangeet')
    const originalIcon = document.querySelector<HTMLElement>('[data-event-id="sangeet"] img')
    const restoreTimeline = () => {
      gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
      if (originalIcon) gsap.set(originalIcon, { clearProps: 'opacity,filter' })
    }
    const killLoops = () => {
      loops.current.forEach((x) => x.kill())
      loops.current = []
    }

    // Starting positions: everything hidden until its entrance
    gsap.set(dimEl, { clipPath: 'inset(0% 0% 100% 0%)' })
    gsap.set(fx, { opacity: 0, xPercent: -50, y: -140 })
    gsap.set(lx, { opacity: 0.25 })
    gsap.set(bm, { opacity: 0 })
    gsap.set(micEl, { opacity: 0, xPercent: -50, yPercent: -50, y: '60vh' })
    gsap.set(glowEl, { opacity: 0 })
    gsap.set(maleEl, { opacity: 0, xPercent: -50, x: '-80vw' })
    gsap.set(femaleEl, { opacity: 0, xPercent: 50, x: '80vw' })

    // Infinite beam sweeps and the stage pulse, all started by the timeline at 4.8s.
    const startLoops = () => {
      killLoops()
      bm.forEach((b, i) => {
        loops.current.push(
          gsap.to(b, { rotation: i % 2 ? 18 : -18, duration: 2.2 + i * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: 'top center' }),
        )
        // The light sources themselves pan and tilt, in step with their beams
        loops.current.push(
          gsap.to(fx[i], { rotation: i % 2 ? 16 : -16, x: i % 2 ? 10 : -10, transformOrigin: 'center 30%', duration: 2.2 + i * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
        )
      })
      loops.current.push(gsap.to(pulseEl, { opacity: 0.55, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
      loops.current.push(gsap.to(micEl, { y: '-=8', duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
      loops.current.push(gsap.to(maleEl, { y: -6, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
      loops.current.push(gsap.to(femaleEl, { y: -6, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.3 }))
      loops.current.push(gsap.to(maleEl, { rotation: 2.5, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
      loops.current.push(gsap.to(femaleEl, { rotation: -2.5, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.3 }))
    }

    const notes = Array.from(el.querySelectorAll<HTMLElement>('[data-note]'))

    if (reduced) {
      gsap.set(dimEl, { clipPath: 'inset(0% 0% 0% 0%)' })
      gsap.set(fx, { opacity: 1, y: 0 })
      gsap.set(lx, { opacity: 1 })
      gsap.set(bm, { opacity: 0.8 })
      gsap.set([micEl, glowEl, maleEl, femaleEl], { opacity: 1, y: 0, x: 0 })
      setStage('reveal')
      return () => {
        restoreTimeline()
        killLoops()
      }
    }

    const tl = gsap.timeline()
    tlRef.current = tl
    tl
      // 1. Background dims from the top with a purple tint; the other icons fade
      .to(others, { opacity: 0.25, duration: 0.9, ease: 'power2.out' }, 0)
      .to(dimEl, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power2.inOut' }, 0)
      // 2. Four moving-head lights drop in one after another, in a row
      .to(fx, { opacity: 1, y: 0, duration: 0.9, ease: 'back.out(1.2)', stagger: 0.6 }, 1.4)
      // Lenses switch on in turn, and each beam follows its lens
      .to(lx, { opacity: 1, duration: 0.25, stagger: 0.25, ease: 'power1.out' }, 3.8)
      .to(bm, { opacity: 0.75, duration: 0.5, stagger: 0.25, ease: 'power1.out' }, 3.8)
      .call(startLoops, undefined, 4.8)
      // 3. The golden microphone rises to the centre under a golden spotlight
      .to(glowEl, { opacity: 1, duration: 1.0, ease: 'sine.out' }, 5.2)
      .to(micEl, { opacity: 1, y: 0, duration: 1.6, ease: 'power3.out' }, 5.2)
      // 4. The male performer enters from the left, the female from the right, each with a small bounce
      .to(maleEl, { opacity: 1, x: 0, duration: 1.6, ease: 'back.out(1.4)' }, 6.4)
      .to(femaleEl, { opacity: 1, x: 0, duration: 1.6, ease: 'back.out(1.4)' }, 6.6)
      // 5. Notes float across the stage; the title and details appear
      .call(() => setStage('reveal'), undefined, 8.2)

    notes.forEach((n, i) => {
      tl.fromTo(n, { y: '10vh', opacity: 0 }, { y: '-100vh', opacity: 0.9, duration: 5, ease: 'power1.out' }, 6.8 + i * 0.25)
      tl.to(n, { x: (i % 2 ? 1 : -1) * 24, duration: 1.2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 6.8 + i * 0.25)
    })

    return () => {
      tl.kill()
      tlRef.current = null
      killLoops()
      restoreTimeline()
    }
    // The sequence depends on reduced-motion; the other values are fixed on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  // Text rises in whenever the stage changes.
  useEffect(() => {
    const box = textBox.current
    if (box && stage !== 'intro') gsap.fromTo(box, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' })
  }, [stage])

  // The celebration starts by default once the reveal is showing, then the overlay returns to the timeline on its own.
  useEffect(() => {
    if (stage === 'reveal') {
      const id = window.setTimeout(() => celebrate(), reduced ? 600 : 1500)
      return () => window.clearTimeout(id)
    }
    if (stage === 'done') {
      const id = window.setTimeout(close, reduced ? 1500 : 3500)
      return () => window.clearTimeout(id)
    }
    // celebrate and close read only refs and stable state; the timers start once per stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, reduced])

  /** Celebration: faster lights, gold confetti, notes spread, both performers celebrate. Runs by default. */
  function celebrate() {
    if (stage !== 'reveal' || busy.current) return
    busy.current = true
    setStage('celebrating')
    const el = root.current
    if (el) {
      Array.from(el.querySelectorAll<HTMLElement>('[data-confetti]')).forEach((c, i) => {
        const data = confetti[i]
        if (!data) return
        gsap.fromTo(
          c,
          { x: 0, y: 0, opacity: 1, scale: 0.6 },
          { x: data.bx * window.innerWidth, y: data.by * window.innerHeight, opacity: 0, scale: 1.1, duration: rnd(1.4, 2.4), ease: 'power3.out', delay: rnd(0, 0.15) },
        )
      })
      Array.from(el.querySelectorAll<HTMLElement>('[data-note-burst]')).forEach((n, i, all) => {
        const angle = (i / all.length) * Math.PI * 2
        const dist = Math.min(window.innerWidth, window.innerHeight) * rnd(0.3, 0.5)
        gsap.fromTo(
          n,
          { x: 0, y: 0, opacity: 1, scale: 0.6 },
          { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: 0, scale: 1.1, duration: 2.2, ease: 'power2.out', delay: i * 0.03 },
        )
      })
    }
    // Lights move faster: speed up each beam sweep
    loops.current.forEach((x) => x.timeScale(2.4))
    // Both performers celebrate with a short dance
    const male = document.querySelector<HTMLElement>('[data-performer="male"]')
    const female = document.querySelector<HTMLElement>('[data-performer="female"]')
    if (male) gsap.fromTo(male, { rotation: -8 }, { rotation: 8, duration: 0.35, yoyo: true, repeat: 5, ease: 'sine.inOut', overwrite: 'auto' })
    if (female) gsap.fromTo(female, { rotation: 8 }, { rotation: -8, duration: 0.35, yoyo: true, repeat: 5, ease: 'sine.inOut', overwrite: 'auto' })
    window.setTimeout(() => {
      busy.current = false
      setStage('done')
    }, 2800)
  }

  function skip() {
    tlRef.current?.progress(1, false)
    setStage('reveal')
  }

  function close() {
    if (closing.current) return
    closing.current = true
    tlRef.current?.kill()
    loops.current.forEach((x) => x.kill())
    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]'))
    gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
    if (reduced || !root.current) {
      onClose()
      return
    }
    gsap.to(root.current, { opacity: 0, duration: 0.9, ease: 'power2.in', onComplete: onClose })
  }

  const { dateText, timeText, venue } = useSangeetDetails(i18n.language, t)

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={t('sangeet.title')} className="fixed inset-0 z-[45] overflow-hidden bg-transparent text-cream">
      {/* Dark purple gradient from the top. The venue background is kept underneath. */}
      <div
        ref={dim}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ clipPath: 'inset(0% 0% 100% 0%)', background: 'linear-gradient(to bottom, rgba(0,0,0,0.92) 0%, rgba(8,8,10,0.6) 45%, rgba(0,0,0,0.25) 100%)' }}
      />
      <div ref={pulse} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] opacity-0" style={{ background: 'radial-gradient(ellipse at 50% 60%, rgba(255,209,102,0.25) 0%, rgba(183,23,158,0.15) 45%, rgba(0,0,0,0) 75%)' }} />
      <GoldenParticles color="255,209,102" density={0.6} />

      {/* Four moving-head fixtures, in one row, with their beams */}
      {FIXTURE_X.map((x, i) => (
        <div key={`beam-${i}`}>
          <div
            ref={(n) => {
              beams.current[i] = n
            }}
            aria-hidden="true"
            className="pointer-events-none absolute z-[2] opacity-0"
            style={{
              left: `${x}%`,
              top: '11%',
              width: 'min(26vw, 180px)',
              height: '78%',
              marginLeft: 'calc(min(26vw, 180px) / -2)',
              transformOrigin: 'top center',
              clipPath: 'polygon(44% 0, 56% 0, 100% 100%, 0 100%)',
              background: `linear-gradient(to bottom, ${LENS_COLORS[i]}cc 0%, ${LENS_COLORS[i]}33 55%, rgba(0,0,0,0) 95%)`,
              filter: 'blur(1px)',
            }}
          />
        </div>
      ))}
      {FIXTURE_X.map((x, i) => (
        <div
          key={`fixture-${i}`}
          ref={(n) => {
            fixtures.current[i] = n
          }}
          className="absolute z-[3] h-[min(20vh,150px)] w-[min(16vw,110px)] opacity-0"
          style={{ left: `${x}%`, top: '3%' }}
        >
          <MovingHead color={LENS_COLORS[i]} id={`f${i}`} />
          {/* Lens glow, switched on in turn */}
          <div
            ref={(n) => {
              lenses.current[i] = n
            }}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[20%] h-[38%] w-[38%] -translate-x-1/2 rounded-full"
            style={{ background: `radial-gradient(circle, #ffffff 0%, ${LENS_COLORS[i]} 45%, rgba(0,0,0,0) 72%)`, boxShadow: `0 0 26px ${LENS_COLORS[i]}` }}
          />
        </div>
      ))}

      {/* Golden spotlight behind the microphone */}
      <div ref={micGlow} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-[3] h-[min(70vw,420px)] w-[min(70vw,420px)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0" style={{ background: 'radial-gradient(circle, rgba(255,209,102,0.55) 0%, rgba(255,209,102,0.15) 40%, rgba(0,0,0,0) 70%)' }} />

      {/* Golden microphone, rising from the bottom to the centre */}
      <div ref={mic} className="pointer-events-none absolute left-1/2 top-1/2 z-[4] h-[min(40vh,320px)] w-[min(24vw,160px)] opacity-0">
        <img
          src={publicUrl(sangeetAssets.microphone)}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="h-full w-full select-none object-contain"
          style={{ filter: 'sepia(1) saturate(3.2) hue-rotate(-12deg) brightness(1.08) drop-shadow(0 10px 18px rgba(0,0,0,0.5))' }}
        />
      </div>

      {/* Male performer: enters from the left of the screen, stands left of the microphone */}
      <div ref={male} data-performer="male" className="pointer-events-none absolute bottom-[12%] left-[18%] z-[5] h-[min(52vh,440px)] w-[min(34vw,200px)] opacity-0">
        <img
          src={publicUrl(sangeetAssets.performerMale)}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
          className="h-full w-full select-none object-contain object-bottom"
        />
      </div>

      {/* Female performer: enters from the right of the screen, stands right of the microphone */}
      <div ref={female} data-performer="female" className="pointer-events-none absolute bottom-[12%] right-[18%] z-[5] h-[min(52vh,440px)] w-[min(34vw,200px)] opacity-0">
        <img
          src={publicUrl(sangeetAssets.performerFemale)}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
          className="h-full w-full select-none object-contain object-bottom"
        />
      </div>

      {/* Floating musical notes */}
      {!reduced && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3] overflow-hidden">
          {Array.from({ length: NOTE_COUNT }, (_, i) => (
            <div key={i} data-note className="absolute" style={{ left: `${8 + ((i * 9) % 84)}%`, bottom: '-10vh', opacity: 0 }}>
              <Note size={26} color={NOTE_COLORS[i % NOTE_COLORS.length]} />
            </div>
          ))}
          {Array.from({ length: BURST_NOTE_COUNT }, (_, i) => (
            <div key={i} data-note-burst className="absolute left-1/2 top-[45%] opacity-0">
              <Note size={24} color={NOTE_COLORS[(i + 1) % NOTE_COLORS.length]} />
            </div>
          ))}
          {confetti.map((c, i) => (
            <span
              key={`confetti-${i}`}
              data-confetti
              className="absolute left-1/2 top-[45%] block opacity-0"
              style={{ width: c.size, height: c.size * 0.5, background: c.color, borderRadius: '2px' }}
            />
          ))}
        </div>
      )}

      {/* Skip / close */}
      <div style={autoPlaying ? { visibility: 'hidden' } : undefined} className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
        {stage === 'intro' ? (
          <button type="button" onClick={skip} className="min-h-11 rounded-full border border-gold/60 bg-black/40 px-4 text-sm text-cream focus-visible:outline-2 focus-visible:outline-gold">
            {t('sangeet.skip')}
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={close} aria-label={t('sangeet.close')} className="flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 px-3 text-cream focus-visible:outline-2 focus-visible:outline-gold">
          ✕
        </button>
      </div>

      {/* Title, event details and the celebrate button */}
      {stage !== 'intro' && (
        <div
          ref={textBox}
          className="absolute inset-x-0 bottom-0 z-[8] flex flex-col items-center gap-3 px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-20 text-center"
        >
          {stage !== 'done' && (
            <>
              {/* Visible event text is the card under the timeline; these details are kept for screen readers only */}
              <dl className="sr-only">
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
            </>
          )}
          {stage === 'done' && (
            <>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** Date, time and venue of the Sangeet event, formatted for the current language. TBA when not yet set. */
function useSangeetDetails(languageCode: string, t: (key: string) => string) {
  const lang = asLang(languageCode)
  const event = findEvent('sangeet')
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
