import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { useExperience } from '../../experience/ExperienceContext'
import { publicUrl } from '../../config/assets'
import { shadiAssets } from '../../config/celebrations'
import { weddingEvents } from '../../config/weddingEvents'
import { couple, TIMEZONE } from '../../data/event'
import { asLang, pick } from '../../lib/localize'
import { INTL_LOCALE } from '../../i18n'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'

/** Scene times, in seconds on the master timeline. */
const T = {
  dim: 0,
  glow: 0.2,
  mandap: 2.4,
  diyas: 4.6,
  agni: 6.6,
  couple: 8.8,
  varmala: 12.2,
  pullBack: 15.4,
  text: 16.6,
} as const

const DIYA_SPOTS = [
  { left: '24%', bottom: '24%' },
  { left: '76%', bottom: '24%' },
  { left: '18%', bottom: '34%' },
  { left: '82%', bottom: '34%' },
  { left: '30%', bottom: '16%' },
  { left: '70%', bottom: '16%' },
]

/** A small diya lamp: an oil bowl with a flame. Lit one by one. */
function Diya() {
  return (
    <svg viewBox="0 0 22 26" width="100%" height="100%" style={{ overflow: 'visible', filter: 'drop-shadow(0 0 6px rgba(255,170,60,0.9))' }}>
      <ellipse cx="11" cy="20" rx="9" ry="4" fill="#c97a1a" />
      <path d="M11 2 C14 7 14 11 11 15 C8 11 8 7 11 2 Z" fill="#ffd166" />
      <circle cx="11" cy="12" r="3" fill="#fff3c4" />
    </svg>
  )
}

/** The Agni: a sacred fire in the havan kund. Its flame flickers gently. */
function AgniFlame() {
  return (
    <svg viewBox="0 0 120 170" width="100%" style={{ overflow: 'visible', filter: 'drop-shadow(0 0 18px rgba(255,170,60,0.85))' }}>
      <defs>
        <radialGradient id="shadi-agni-grad" cx="50%" cy="70%" r="60%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="45%" stopColor="#ff8a3d" />
          <stop offset="100%" stopColor="#c1121f" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="152" rx="48" ry="10" fill="#c97a1a" />
      <g className="shadi-flame" style={{ transformOrigin: '60px 150px' }}>
        <path d="M60 14 C78 52 96 72 92 108 C89 134 76 150 60 150 C44 150 31 134 28 108 C24 72 42 52 60 14 Z" fill="url(#shadi-agni-grad)" opacity="0.92" />
        <path d="M60 60 C70 86 78 100 75 122 C72 140 66 146 60 146 C54 146 48 140 45 122 C42 100 50 86 60 60 Z" fill="#fff3c4" opacity="0.85" />
      </g>
    </svg>
  )
}

interface Props {
  /** Called when the guest closes the ceremony with ✕, to return to the timeline. */
  onClose: () => void
}

/**
 * The Shadi ceremony, opened by one click on the Shadi timeline icon. Everything after the click is automatic:
 *  1. The venue dims from the top; the timeline fades back; golden glow and dust rise; the instrumental starts.
 *  2. The mandap (the Shadi icon artwork) is unveiled from below, and the diyas light one by one.
 *  3. The sacred fire is lit in the havan kund in front of the mandap.
 *  4. The bride and groom enter from opposite sides, once their art is supplied (slots are empty until then).
 *  5. The varmala moment: a golden burst and rose petals. The garland exchange needs supplied art, so it is not drawn.
 *  6. The camera pulls back, and the wedding text fades in at the bottom.
 *  7. The final composition stays on screen. Only ✕ returns to the timeline.
 * Reduced motion shows the final composition at once.
 */
export default function ShadiCeremony({ onClose }: Props) {
  const { t, i18n } = useTranslation()
  const reduced = useReducedMotion()
  const { setTrackOverride, autoPlaying } = useExperience()
  const lang = asLang(i18n.language)
  const [burst, setBurst] = useState(0)
  const event = weddingEvents.find((e) => e.id === 'shadi') ?? weddingEvents[0]

  const dateText = event.date
    ? new Intl.DateTimeFormat(INTL_LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TIMEZONE }).format(
        new Date(`${event.date}T12:00:00+05:30`),
      )
    : t('scenes.meta.tba')
  const timeText = event.startTime
    ? `${new Intl.DateTimeFormat(INTL_LOCALE[lang], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(
        new Date(Date.UTC(2000, 0, 1, ...(event.startTime.split(':').map(Number) as [number, number]))),
      )} ${t('scenes.meta.ist')}`
    : t('scenes.meta.tba')
  const coupleNames = `${pick(couple.bride, lang)} & ${pick(couple.groom, lang)}`

  const root = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const flash = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const mandap = useRef<HTMLImageElement>(null)
  const diyaEls = useRef<(HTMLDivElement | null)[]>([])
  const fire = useRef<HTMLDivElement>(null)
  const bride = useRef<HTMLImageElement>(null)
  const groom = useRef<HTMLImageElement>(null)
  const lines = useRef<(HTMLElement | null)[]>([])
  const shimmer = useRef<HTMLSpanElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const loops = useRef<gsap.core.Tween[]>([])
  const holdTimer = useRef<number | null>(null)
  const closing = useRef(false)

  // The soft instrumental plays for the whole ceremony. Changing track crossfades, so nothing overlaps.
  useEffect(() => {
    setTrackOverride('invitation')
    return () => setTrackOverride(null)
  }, [setTrackOverride])

  // Master timeline. Runs once per mount; the parent remounts it for replay.
  useEffect(() => {
    const bg = backdrop.current
    const glowEl = glow.current
    const flashEl = flash.current
    const stageEl = stage.current
    const mandapEl = mandap.current
    const fireEl = fire.current
    const brideEl = bride.current
    const groomEl = groom.current
    const diyas = diyaEls.current.filter((n): n is HTMLDivElement => !!n)
    const textEls = lines.current.filter((n): n is HTMLElement => !!n)
    const shimmerEl = shimmer.current
    if (!bg || !glowEl || !flashEl || !stageEl || !mandapEl || !fireEl) return

    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]')).filter((n) => n.dataset.eventId !== 'shadi')
    const shadiIcon = document.querySelector<HTMLElement>('[data-event-id="shadi"] img')
    const restoreTimeline = () => {
      gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
      if (shadiIcon) gsap.set(shadiIcon, { clearProps: 'opacity,filter' })
    }

    // Start state. Centring uses xPercent/yPercent, because GSAP transforms would overwrite Tailwind translate classes.
    gsap.set([glowEl, flashEl], { xPercent: -50, yPercent: -50 })
    gsap.set(stageEl, { scale: 1.06, transformOrigin: '50% 45%' })
    gsap.set(mandapEl, { xPercent: -50, clipPath: 'inset(100% 0% 0% 0%)', y: 24, opacity: 1 })
    gsap.set(bg, { clipPath: 'inset(0% 0% 100% 0%)' })
    gsap.set(glowEl, { opacity: 0, scale: 0.4 })
    gsap.set(flashEl, { opacity: 0 })
    gsap.set(diyas, { opacity: 0.12 })
    gsap.set(fireEl, { xPercent: -50, opacity: 0, scale: 0.3, transformOrigin: '50% 100%' })
    if (brideEl) gsap.set(brideEl, { opacity: 0, xPercent: -50, x: '40vw' })
    if (groomEl) gsap.set(groomEl, { opacity: 0, xPercent: -50, x: '-40vw' })
    gsap.set(textEls, { opacity: 0, y: 14 })
    if (shimmerEl) gsap.set(shimmerEl, { backgroundPosition: '0% 50%' })

    if (reduced) {
      // Final composition at once: no motion, no particles, no flicker
      gsap.set(bg, { clipPath: 'inset(0% 0% 0% 0%)' })
      gsap.set(glowEl, { opacity: 0.6, scale: 1 })
      gsap.set(mandapEl, { clipPath: 'inset(0% 0% 0% 0%)', y: 0 })
      gsap.set(diyas, { opacity: 1 })
      gsap.set(fireEl, { opacity: 1, scale: 1 })
      if (brideEl) gsap.set(brideEl, { opacity: 1, x: '14vw' })
      if (groomEl) gsap.set(groomEl, { opacity: 1, x: '-14vw' })
      gsap.set(textEls, { opacity: 1, y: 0 })
      gsap.set(others, { opacity: 0.25 })
      if (shadiIcon) gsap.set(shadiIcon, { opacity: 0 })
      holdTimer.current = window.setTimeout(close, 4000)
      return () => {
        if (holdTimer.current) window.clearTimeout(holdTimer.current)
        restoreTimeline()
      }
    }

    const tl = gsap.timeline()
    tlRef.current = tl
    tl
      // 1. Dim from the top, timeline fades back, the Shadi icon steps aside (the mandap takes its place)
      .to(bg, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'power2.inOut' }, T.dim)
      .to(others, { opacity: 0.25, duration: 1.0, ease: 'power2.out' }, T.dim)
      .set(shadiIcon ? [shadiIcon] : [], { opacity: 0 }, T.dim)
      .to(glowEl, { opacity: 0.7, scale: 1, duration: 2.0, ease: 'power2.out' }, T.glow)
      // 2. The mandap is unveiled from below, lifting into place
      .to(mandapEl, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 2.2, ease: 'power3.out' }, T.mandap)
      .to(diyas, { opacity: 1, duration: 0.5, stagger: 0.3, ease: 'power1.out' }, T.diyas)
      // 3. The sacred fire is lit in the havan kund
      .to(fireEl, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' }, T.agni)
      // 4. The couple enters from opposite sides (only when the art is supplied; empty slots stay hidden)
      .to(brideEl ? [brideEl] : [], { opacity: 1, x: '14vw', duration: 3.0, ease: 'power2.out' }, T.couple)
      .to(groomEl ? [groomEl] : [], { opacity: 1, x: '-14vw', duration: 3.0, ease: 'power2.out' }, T.couple + 0.4)
      // 5. Varmala: a golden flash behind the couple, a warmer mandap, and rose petals
      .to(flashEl, { opacity: 0.8, duration: 0.6, ease: 'power2.out' }, T.varmala)
      .to(flashEl, { opacity: 0, duration: 1.6, ease: 'power2.in' }, T.varmala + 0.6)
      .to(stageEl, { filter: 'brightness(1.12)', duration: 1.2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, T.varmala)
      .call(() => setBurst((b) => b + 1), undefined, T.varmala + 0.4)
      // 6. The camera pulls back; the wedding text fades in at the bottom
      .to(stageEl, { scale: 1, duration: 3.4, ease: 'power1.inOut' }, T.pullBack)
      .to(textEls, { opacity: 1, y: 0, duration: 1.0, stagger: 0.35, ease: 'power2.out' }, T.text)
      // 7. Final composition: the camera drifts out very slowly and stays there
      .to(stageEl, { scale: 0.98, duration: 8, ease: 'sine.inOut' }, T.text + 4)
      // The composition holds for a few seconds, then the ceremony closes and the timeline returns
      .call(
        () => {
          holdTimer.current = window.setTimeout(close, 4000)
        },
        undefined,
        T.text + 7,
      )

    // Fire flickers and the diyas breathe, for as long as the composition is on screen
    const flameEl = fireEl.querySelector<SVGGElement>('.shadi-flame')
    if (flameEl) loops.current.push(gsap.to(flameEl, { scaleY: 1.06, scaleX: 0.96, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '60px 150px' }))
    loops.current.push(gsap.to(fireEl, { filter: 'brightness(1.12)', duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: T.agni + 1.4 }))
    // The gold shimmer on the couple's names
    if (shimmerEl) loops.current.push(gsap.to(shimmerEl, { backgroundPosition: '200% 50%', duration: 4, ease: 'none', repeat: -1, delay: T.text + 1 }))

    return () => {
      tl.kill()
      tlRef.current = null
      loops.current.forEach((x) => x.kill())
      loops.current = []
      if (holdTimer.current) window.clearTimeout(holdTimer.current)
      restoreTimeline()
    }
    // The sequence depends on reduced motion; the other values are fixed on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  /** Fades the ceremony out and returns to the timeline. Used by the automatic close and by ✕. */
  function close() {
    if (closing.current) return
    closing.current = true
    if (holdTimer.current) window.clearTimeout(holdTimer.current)
    tlRef.current?.kill()
    loops.current.forEach((x) => x.kill())
    loops.current = []
    if (reduced || !root.current) {
      onClose()
      return
    }
    gsap.to(root.current, { opacity: 0, duration: 1.0, ease: 'power2.in', onComplete: onClose })
  }

  const iconBtn = 'flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 px-3 text-cream focus-visible:outline-2 focus-visible:outline-gold'

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={t('shadi.ritualLabel')} className="fixed inset-0 z-[45] overflow-hidden bg-transparent text-cream">
      {/* Dusk from the top, over the unchanged venue background */}
      <div
        ref={backdrop}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ clipPath: 'inset(0% 0% 100% 0%)', background: 'linear-gradient(to bottom, rgba(74,12,23,0.7) 0%, rgba(40,6,10,0.55) 55%, rgba(0,0,0,0.3) 100%)' }}
      />
      <GoldenParticles color="255,217,122" density={0.5} />
      {!reduced && <FlowerShower variant="ambient" count={10} rose />}

      {/* Golden glow and the flash behind the couple */}
      <div
        ref={glow}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[40%] z-[2] h-[min(90vw,560px)] w-[min(90vw,560px)] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,217,122,0.5) 0%, rgba(193,18,31,0.2) 45%, rgba(0,0,0,0) 72%)' }}
      />
      <div
        ref={flash}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[40%] z-[3] h-[min(80vw,480px)] w-[min(80vw,480px)] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,246,210,0.95) 0%, rgba(255,209,102,0.4) 40%, rgba(0,0,0,0) 70%)' }}
      />

      {/* The stage: mandap, diyas, sacred fire and the couple. The camera moves this as one piece. */}
      <div ref={stage} className="pointer-events-none absolute inset-0 z-[4]">
        <img
          ref={mandap}
          src={publicUrl(shadiAssets.mandap)}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="absolute left-1/2 top-[10%] w-[min(86vw,520px)] select-none object-contain"
          style={{ filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.55))' }}
        />

        {/* Diyas around the mandap, lit one by one */}
        {DIYA_SPOTS.map((p, i) => (
          <div
            key={i}
            ref={(n) => {
              diyaEls.current[i] = n
            }}
            aria-hidden="true"
            className="absolute h-[28px] w-[22px]"
            style={{ left: p.left, bottom: p.bottom }}
          >
            <Diya />
          </div>
        ))}

        {/* Havan kund and the sacred fire */}
        <div ref={fire} aria-hidden="true" className="absolute left-1/2 bottom-[22%] w-[min(24vw,120px)]">
          <AgniFlame />
        </div>

        {/* Bride and groom: slots for the supplied art. Hidden until the image is present. */}
        <img
          ref={bride}
          src={publicUrl(shadiAssets.bride)}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
          className="absolute bottom-[12%] left-1/2 h-[min(56vh,460px)] w-auto select-none object-contain opacity-0"
        />
        <img
          ref={groom}
          src={publicUrl(shadiAssets.groom)}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
          className="absolute bottom-[12%] left-1/2 h-[min(58vh,470px)] w-auto select-none object-contain opacity-0"
        />
      </div>

      {/* Wedding text at the bottom, with no card behind it */}
      <div className="pointer-events-none absolute inset-x-4 z-[8] text-center" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 1.25rem)' }}>
        <h1
          ref={(n) => {
            lines.current[0] = n
          }}
          className="font-serif text-[clamp(1.8rem,6vmin,3rem)] tracking-[0.12em]"
          style={{ color: '#e9c46a', textShadow: '0 2px 18px rgba(0,0,0,0.7)' }}
        >
          {t('shadi.heading')}
        </h1>
        <p
          ref={(n) => {
            lines.current[1] = n
          }}
          className="mt-1 text-[clamp(0.9rem,2.6vmin,1.1rem)] italic text-cream"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.7)' }}
        >
          {t('shadi.subheading')}
        </p>
        <div aria-hidden="true" className="mx-auto mt-3 h-px w-28 bg-gold/70" />
        <p
          ref={(n) => {
            lines.current[2] = n
          }}
          className="mx-auto mt-3 max-w-md text-[clamp(0.85rem,2.3vmin,1rem)] leading-relaxed text-cream/95"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.7)' }}
        >
          {t('shadi.description')}
        </p>
        <p
          ref={(n) => {
            lines.current[3] = n
          }}
          className="mt-3 font-serif text-[clamp(1.3rem,4vmin,1.9rem)]"
          style={{ color: '#ffe9a8', textShadow: '0 2px 16px rgba(0,0,0,0.7)' }}
        >
          <span
            ref={shimmer}
            className="bg-[linear-gradient(90deg,#e9c46a_0%,#fff3c4_25%,#e9c46a_50%,#fff3c4_75%,#e9c46a_100%)] bg-[length:200%_100%] bg-clip-text text-transparent"
          >
            {coupleNames}
          </span>
        </p>
        <div aria-hidden="true" className="mx-auto mt-3 h-px w-28 bg-gold/70" />
        <p
          ref={(n) => {
            lines.current[4] = n
          }}
          className="mt-3 text-[clamp(0.85rem,2.3vmin,1rem)] text-cream"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.7)' }}
        >
          {dateText}
        </p>
        <p
          ref={(n) => {
            lines.current[5] = n
          }}
          className="text-[clamp(0.85rem,2.3vmin,1rem)] text-cream"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.7)' }}
        >
          {timeText}
        </p>
        <p
          ref={(n) => {
            lines.current[6] = n
          }}
          className="text-[clamp(0.85rem,2.3vmin,1rem)] text-cream"
          style={{ textShadow: '0 1px 10px rgba(0,0,0,0.7)' }}
        >
          {event.venue ?? t('scenes.meta.tba')}
        </p>
      </div>

      {/* Rose petals on the varmala burst */}
      {!reduced && burst > 0 && <FlowerShower key={burst} variant="burst" burstKey={burst} count={36} rose />}

      {/* Only ✕ returns to the timeline. Clicking the Shadi icon again replays the ceremony. */}
      <div style={autoPlaying ? { visibility: 'hidden' } : undefined} className="absolute inset-x-0 top-0 z-20 flex items-center justify-end px-3 pt-[calc(env(safe-area-inset-top)+4.25rem)]">
        <button type="button" onClick={close} aria-label={t('shadi.closeLabel')} className={iconBtn}>
          ✕
        </button>
      </div>
    </div>
  )
}
