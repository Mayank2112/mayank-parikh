import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { useExperience } from '../../experience/ExperienceContext'
import { publicUrl } from '../../config/assets'
import { baaratAssets } from '../../config/celebrations'
import { weddingEvents } from '../../config/weddingEvents'
import { couple, TIMEZONE } from '../../data/event'
import { asLang, pick } from '../../lib/localize'
import { INTL_LOCALE } from '../../i18n'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'
import Fireworks, { type BurstSpec } from './Fireworks'
import type { IdolStart } from './GaneshBlessing'

interface Props {
  /** Where the Baarat icon sits on the timeline. The horse starts from exactly there. */
  from: IdolStart | null
  onClose: () => void
}

/** Dhol tempo: about 110 beats a minute. */
const BEAT_SECONDS = 60 / 110
const GHODI_RATIO = 1.18
const RING_COUNT = 5
const FIREWORK_COLORS = ['#ffd166', '#ff6b35', '#e63946', '#f4a261', '#fff1b8']

/** Scene times, in seconds on the main timeline. */
const T = {
  dusk: 0,
  groomEnter: 1.2,
  groomArrive: 3.8,
  spotlight: 3.8,
  dhol: 4.2,
  rays: 5.0,
  text: 6.6,
  finale: 8.4,
} as const

function buildBursts(): BurstSpec[] {
  const spots: [number, number][] = [
    [18, 24],
    [82, 20],
    [50, 14],
    [30, 36],
    [72, 38],
    [50, 30],
  ]
  return spots.map(([x, y], i) => ({ x, y, color: FIREWORK_COLORS[i % FIREWORK_COLORS.length], at: T.finale + 0.3 + i * 0.7 }))
}

/**
 * The Royal Baarat, opened from the timeline's Baarat icon. One click starts it; nothing needs tapping.
 *  1. The timeline fades back, the venue dims to warm dusk, golden glow and dust rise, and the dhol track fades in.
 *  2. The groom's horse enters from the left and stops left of centre.
 *  3. Dhol players and dancers enter from the right, staggered (their slots fill once the art is supplied).
 *  4. A golden spotlight, a floral arch and light rays settle on the groom, with rose petals falling.
 *  5. The announcement fades in on the right (on phones, at the top).
 *  6. Fireworks and a final shower. The last frame stays until the guest closes it or replays.
 * Skip jumps to the final frame. Reduced motion shows the final frame straight away.
 */
export default function BaaratArrival({ from, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const reduced = useReducedMotion()
  const { setTrackOverride, autoPlaying } = useExperience()
  const lang = asLang(i18n.language)
  const [bursts] = useState(buildBursts)
  const event = weddingEvents.find((e) => e.id === 'baarat') ?? weddingEvents[0]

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
  const groomName = pick(couple.groom, lang)

  const root = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const rays = useRef<HTMLDivElement>(null)
  const spot = useRef<HTMLDivElement>(null)
  const arch = useRef<HTMLDivElement>(null)
  const ghodi = useRef<HTMLDivElement>(null)
  const bobEl = useRef<HTMLImageElement>(null)
  const holdTimer = useRef<number | null>(null)
  const dhol = useRef<HTMLImageElement>(null)
  const baraati = useRef<HTMLImageElement>(null)
  const ringEls = useRef<(HTMLDivElement | null)[]>([])
  const textBlock = useRef<HTMLDivElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const loops = useRef<gsap.core.Tween[]>([])
  const beatLoop = useRef<gsap.core.Tween | null>(null)
  const closing = useRef(false)

  // The dhol track plays for the whole procession. Changing track crossfades, so nothing overlaps.
  useEffect(() => {
    setTrackOverride('haldi')
    return () => setTrackOverride(null)
  }, [setTrackOverride])

  // Main sequence. Runs once per mount; the parent remounts it for replay.
  useEffect(() => {
    const bg = backdrop.current
    const glowEl = glow.current
    const raysEl = rays.current
    const spotEl = spot.current
    const archEl = arch.current
    const horse = ghodi.current
    const dholEl = dhol.current
    const baraatiEl = baraati.current
    const rings = ringEls.current.filter((n): n is HTMLDivElement => !!n)
    const textEl = textBlock.current
    if (!bg || !glowEl || !raysEl || !spotEl || !archEl || !horse || !textEl) return

    const vw = window.innerWidth
    const vh = window.innerHeight
    const W = Math.min(vw * 0.42, 260)
    const H = W * GHODI_RATIO
    const start = from ?? { left: vw / 2 - 40, top: vh / 2 - 40, width: 80, height: 80 }
    // The horse box is W x H at its final size. It is moved and scaled from the timeline icon (transform origin top-left).
    // The groom stands left of centre, with the horse's feet at mid-screen, above the details panel.
    const target = { x: vw * 0.32 - W / 2, y: vh * 0.5 - H }
    const startScale = start.width / W
    const startPos = {
      x: start.left + start.width / 2 - (W * startScale) / 2,
      y: start.top + start.height / 2 - (H * startScale) / 2,
    }
    const xDhol = vw * 0.18
    const xBaraati = vw * 0.36

    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]')).filter((n) => n.dataset.eventId !== 'baarat')
    const baaratIcon = document.querySelector<HTMLElement>('[data-event-id="baarat"] img')
    const restoreTimeline = () => {
      gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
      if (baaratIcon) gsap.set(baaratIcon, { clearProps: 'filter,opacity' })
    }
    const killLoops = () => {
      loops.current.forEach((x) => x.kill())
      loops.current = []
      beatLoop.current?.kill()
      beatLoop.current = null
    }

    // Groom stands centred on its own spot, so its x is a pixel offset from centre
    gsap.set([glowEl, raysEl, spotEl, archEl, ...rings], { xPercent: -50, yPercent: -50 })
    gsap.set(bg, { clipPath: 'inset(0% 0% 100% 0%)' })
    gsap.set(glowEl, { opacity: 0, scale: 0.4 })
    gsap.set(raysEl, { opacity: 0, rotation: 0 })
    gsap.set(spotEl, { opacity: 0, scale: 0.6 })
    gsap.set(archEl, { opacity: 0, scale: 0.85 })
    // The horse starts exactly on the timeline's Baarat icon
    gsap.set(horse, { left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', x: startPos.x, y: startPos.y, scale: startScale, opacity: 1 })
    if (dholEl) gsap.set(dholEl, { opacity: 0, x: vw * 0.5, xPercent: -50 })
    if (baraatiEl) gsap.set(baraatiEl, { opacity: 0, x: vw * 0.5, xPercent: -50 })
    gsap.set(rings, { opacity: 0, scale: 0.4 })
    const lines = Array.from(textEl.children)
    gsap.set(lines, { opacity: 0, y: 14 })

    if (reduced) {
      // Final frame straight away: no motion, no particles, no fireworks
      gsap.set(bg, { clipPath: 'inset(0% 0% 0% 0%)' })
      gsap.set(glowEl, { opacity: 0.7, scale: 1 })
      gsap.set(spotEl, { opacity: 0.8, scale: 1 })
      gsap.set(archEl, { opacity: 0.9, scale: 1 })
      gsap.set(horse, { x: target.x, y: target.y, scale: 1 })
      if (dholEl) gsap.set(dholEl, { opacity: 1, x: xDhol })
      if (baraatiEl) gsap.set(baraatiEl, { opacity: 1, x: xBaraati })
      gsap.set(lines, { opacity: 1, y: 0 })
      gsap.set(others, { opacity: 0.25 })
      // The horse stands in place of the timeline icon, so the icon is hidden while it is on screen
      if (baaratIcon) gsap.set(baaratIcon, { opacity: 0 })
      return () => {
        restoreTimeline()
      }
    }

    // Beat: a gold ring out from the groom on each dhol beat, with the spotlight pulsing lightly
    let ringIndex = 0
    const beat = () => {
      const ring = rings[ringIndex % rings.length]
      ringIndex += 1
      if (ring) gsap.fromTo(ring, { scale: 0.4, opacity: 0.85 }, { scale: 2.2, opacity: 0, duration: 1.1, ease: 'power2.out', overwrite: 'auto' })
      gsap.fromTo(spotEl, { opacity: 0.8 }, { opacity: 1, duration: 0.1, yoyo: true, repeat: 1, ease: 'sine.inOut', overwrite: 'auto' })
    }

    const tl = gsap.timeline()
    tlRef.current = tl
    tl
      // 1. Dusk falls over the venue, the timeline fades back, the Baarat icon glows, golden glow rises
      .to(bg, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power2.inOut' }, T.dusk)
      .to(others, { opacity: 0.25, duration: 0.9, ease: 'power2.out' }, T.dusk)
      .to(baaratIcon ? [baaratIcon] : [], { filter: 'drop-shadow(0 0 22px rgba(255,190,80,1)) drop-shadow(0 0 40px rgba(230,57,70,0.6))', duration: 0.7, ease: 'power2.out' }, 0.1)
      .set(baaratIcon ? [baaratIcon] : [], { opacity: 0 }, T.groomEnter)
      .to(glowEl, { opacity: 0.7, scale: 1, duration: 1.4, ease: 'power2.out' }, 0.2)
      // 2. The groom's horse enters from the left and stops left of centre
      .to(horse, { x: target.x, y: target.y, scale: 1, duration: 2.6, ease: 'power2.inOut' }, T.groomEnter)
      // 3. Dhol players and dancers enter from the right, staggered (only once art is supplied)
      .to(dholEl ? [dholEl] : [], { opacity: 1, x: xDhol, duration: 1.6, ease: 'power3.out' }, T.dhol)
      .to(baraatiEl ? [baraatiEl] : [], { opacity: 1, x: xBaraati, duration: 1.6, ease: 'power3.out' }, T.dhol + 0.4)
      // 4. Golden spotlight, floral arch and light rays on the groom
      .to(spotEl, { opacity: 1, scale: 1, duration: 1.0, ease: 'power2.out' }, T.spotlight)
      .to(archEl, { opacity: 0.9, scale: 1, duration: 1.2, ease: 'power2.out' }, T.spotlight + 0.3)
      .to(raysEl, { opacity: 0.45, duration: 1.2, ease: 'sine.out' }, T.rays)
      // 5. Announcement fades in
      .to(lines, { opacity: 1, y: 0, duration: 0.9, stagger: 0.22, ease: 'power2.out' }, T.text)
      // 6. Finale: the shower and fireworks run, then the last frame stays
      .call(
        () => {
          killLoops()
          gsap.to(raysEl, { opacity: 0.25, duration: 1.2, ease: 'sine.out' })
          // The animation is done: return to the main timeline after a short hold
          holdTimer.current = window.setTimeout(close, 3500)
        },
        undefined,
        T.finale,
      )

    // The horse keeps a gentle bob while it walks in and stands. This is a movement, not a leg-walk cycle.
    // It bobs the inner image, so the box's transform (its position) is never touched by the bob.
    if (bobEl.current) loops.current.push(gsap.to(bobEl.current, { y: -6, duration: BEAT_SECONDS * 2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.2 }))
    // Light rays turn slowly while the spotlight is on
    loops.current.push(gsap.to(raysEl, { rotation: 360, duration: 40, ease: 'none', repeat: -1, delay: T.rays }))
    // Dhol beat, from the moment the groom has arrived until the finale
    beatLoop.current = gsap.to({}, { duration: BEAT_SECONDS, repeat: -1, delay: T.spotlight, onRepeat: beat })

    return () => {
      tl.kill()
      tlRef.current = null
      killLoops()
      if (holdTimer.current) window.clearTimeout(holdTimer.current)
      restoreTimeline()
    }
    // The sequence depends on the viewport and reduced motion; the other values are fixed on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  /** Skip jumps to the final frame, which stays until the guest closes it. */
  function skip() {
    tlRef.current?.progress(1, false)
  }

  function close() {
    if (closing.current) return
    closing.current = true
    tlRef.current?.kill()
    loops.current.forEach((x) => x.kill())
    loops.current = []
    beatLoop.current?.kill()
    beatLoop.current = null
    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]'))
    gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
    if (reduced || !root.current) {
      onClose()
      return
    }
    gsap.to(root.current, { opacity: 0, duration: 0.9, ease: 'power2.in', onComplete: onClose })
  }

  const btn =
    'min-h-11 rounded-full border border-gold/60 bg-black/40 px-4 text-sm text-cream focus-visible:outline-2 focus-visible:outline-gold'
  const closeBtn =
    'flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 px-3 text-cream focus-visible:outline-2 focus-visible:outline-gold'

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={t('baarat.title')} className="fixed inset-0 z-[45] overflow-hidden bg-transparent text-cream">
      {/* 1. Warm dusk from the top, over the unchanged venue background */}
      <div
        ref={backdrop}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ clipPath: 'inset(0% 0% 100% 0%)', background: 'linear-gradient(to bottom, rgba(92,10,20,0.88) 0%, rgba(40,6,10,0.7) 50%, rgba(0,0,0,0.35) 100%)' }}
      />
      <GoldenParticles color="255,209,102" density={0.6} />
      {!reduced && <FlowerShower variant="ambient" count={14} rose />}

      {/* Light rays and the spotlight on the groom's spot (left of centre, 32% across, 62% down) */}
      <div
        ref={rays}
        aria-hidden="true"
        className="pointer-events-none absolute z-[2] h-[160vmax] w-[160vmax]"
        style={{
          left: '32%',
          top: '50%',
          background: 'repeating-conic-gradient(from 0deg, rgba(255,226,140,0.5) 0deg 6deg, rgba(255,226,140,0) 6deg 22deg)',
          WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 55%)',
          maskImage: 'radial-gradient(circle, #000 0%, transparent 55%)',
        }}
      />
      <div
        ref={glow}
        aria-hidden="true"
        className="pointer-events-none absolute z-[2] h-[min(90vw,520px)] w-[min(90vw,520px)] rounded-full"
        style={{ left: '50%', top: '60%', background: 'radial-gradient(circle, rgba(255,209,102,0.5) 0%, rgba(230,57,70,0.2) 45%, rgba(0,0,0,0) 72%)' }}
      />
      <div
        ref={spot}
        aria-hidden="true"
        className="pointer-events-none absolute z-[3] h-[min(70vw,380px)] w-[min(70vw,380px)] rounded-full"
        style={{ left: '32%', top: '50%', background: 'radial-gradient(ellipse at center, rgba(255,241,184,0.55) 0%, rgba(255,209,102,0.18) 40%, rgba(0,0,0,0) 70%)' }}
      />
      {/* Floral arch over the groom's spot: marigold and rose garlands, drawn as an SVG outline */}
      <div ref={arch} aria-hidden="true" className="pointer-events-none absolute z-[4] h-[min(70vw,360px)] w-[min(70vw,360px)]" style={{ left: '32%', top: '22%' }}>
        <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ overflow: 'visible', filter: 'drop-shadow(0 0 8px rgba(255,190,80,0.8))' }}>
          <path d="M30 190 V90 C30 30 170 30 170 90 V190" fill="none" stroke="#e0b04a" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
          {Array.from({ length: 13 }, (_, i) => {
            const a = Math.PI * (1 - i / 12)
            const x = 100 + Math.cos(a) * 70
            const y = 90 - Math.sin(a) * 60
            return <circle key={i} cx={x} cy={y} r={i % 2 ? 5 : 7} fill={i % 2 ? '#ff7a6b' : '#ffb84d'} opacity="0.9" />
          })}
        </svg>
      </div>

      {/* Dhol beat rings on the groom's spot */}
      {Array.from({ length: RING_COUNT }, (_, i) => (
        <div
          key={i}
          ref={(n) => {
            ringEls.current[i] = n
          }}
          aria-hidden="true"
          className="pointer-events-none absolute z-[3] h-[min(40vw,200px)] w-[min(40vw,200px)] rounded-full border-2 border-gold"
          style={{ left: '32%', top: '50%', boxShadow: '0 0 14px rgba(255,209,102,0.7)' }}
        />
      ))}

      {/* 2. The groom's horse: the Baarat icon artwork, entering from the left */}
      <div ref={ghodi} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[5]" style={{ filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.6))' }}>
        <img
          ref={bobEl}
          src={publicUrl(baaratAssets.ghodi)}
          alt=""
          draggable={false}
          decoding="async"
          className="block h-full w-full select-none object-contain"
        />
      </div>

      {/* 3. Dhol players and dancers: slots for the supplied art. Hidden until an image is present. */}
      <img
        ref={dhol}
        src={publicUrl(baaratAssets.dhol)}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
        className="pointer-events-none absolute bottom-[8%] z-[5] h-[min(40vh,300px)] w-auto select-none object-contain opacity-0"
        style={{ left: '50%' }}
      />
      <img
        ref={baraati}
        src={publicUrl(baaratAssets.baraati)}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
        className="pointer-events-none absolute bottom-[8%] z-[5] h-[min(36vh,270px)] w-auto select-none object-contain opacity-0"
        style={{ left: '50%' }}
      />

      {/* 5. Announcement: right of centre on desktop, at the top on phones */}
      {/* Announcement, at the bottom in the same panel style as the timeline's event details */}
      <div className="pointer-events-none absolute inset-x-4 z-[8]" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 4.5rem)' }}>
        <article ref={textBlock} className="mx-auto w-full max-w-md rounded-2xl border border-gold/50 bg-black/45 p-5 text-center backdrop-blur">
          <p className="text-[clamp(0.7rem,2vmin,0.85rem)] font-semibold uppercase tracking-[0.3em]" style={{ color: '#f5d98a' }}>
            {t('baarat.eyebrow')}
          </p>
          <h2 className="mt-1 font-serif text-[clamp(1.4rem,4.4vmin,2rem)]" style={{ color: '#ffe9a8' }}>
            {t('baarat.heading')}
          </h2>
          <p className="mt-2 text-[clamp(0.85rem,2.3vmin,1rem)] leading-relaxed text-cream/95">{t('baarat.message')}</p>
          <p className="mt-3 font-serif text-[clamp(1.1rem,3.4vmin,1.4rem)]" style={{ color: '#ffe9a8' }}>
            {groomName}
          </p>
          <p className="mt-1 text-[clamp(0.85rem,2.3vmin,1rem)] text-cream/90">{dateText}</p>
          <p className="text-[clamp(0.85rem,2.3vmin,1rem)] text-cream/90">{timeText}</p>
          <p className="text-[clamp(0.85rem,2.3vmin,1rem)] text-cream/90">{event.venue ?? t('scenes.meta.tba')}</p>
        </article>
      </div>

      {/* 6. Fireworks in the finale */}
      {!reduced && <Fireworks bursts={bursts} />}

      {/* Controls */}
      <div style={autoPlaying ? { visibility: 'hidden' } : undefined} className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-[calc(env(safe-area-inset-top)+4.25rem)]">
        <button type="button" onClick={skip} className={btn}>
          {t('baarat.skip')}
        </button>
        <button type="button" onClick={close} aria-label={t('baarat.close')} className={closeBtn}>
          ✕
        </button>
      </div>
    </div>
  )
}
