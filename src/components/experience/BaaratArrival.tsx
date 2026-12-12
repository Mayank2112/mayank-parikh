import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { useExperience } from '../../experience/ExperienceContext'
import { publicUrl } from '../../config/assets'
import { baaratAssets } from '../../config/celebrations'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'
import Fireworks, { type BurstSpec } from './Fireworks'
import type { IdolStart } from './GaneshBlessing'

interface Props {
  /** Where the Baarat icon sits on the timeline. The ghodi starts from exactly there. */
  from: IdolStart | null
  onClose: () => void
}

/** Dhol tempo: about 110 beats a minute. */
const BEAT_SECONDS = 60 / 110
/** Time the ghodi starts walking, after it has arrived on the road. */
const WALK_AT = 3.0
const LAMP_PAIRS = 8
const RING_COUNT = 6
/** Aspect ratio of the ghodi artwork (baarat.png). */
const GHODI_RATIO = 1.18
const FIREWORK_COLORS = ['#ffd166', '#ff6b35', '#e63946', '#f4a261', '#fff1b8']

interface Lamp {
  side: number
  x: number
  y: number
  scale: number
}

/**
 * Lamps line the road in two rows. Index 0 is the farthest, so they light from far to near.
 * Positions follow the road edges (a simple perspective): farther lamps are higher and smaller.
 */
function buildLamps(): Lamp[] {
  const lamps: Lamp[] = []
  for (let i = 0; i < LAMP_PAIRS; i++) {
    const t = i / (LAMP_PAIRS - 1)
    const y = 42 + 54 * Math.pow(t, 1.5)
    const halfWidth = 8 + ((y - 42) / 58) * 42
    const scale = 0.28 + 0.9 * Math.pow(t, 1.5)
    lamps.push({ side: -1, x: 50 - (halfWidth + 3), y, scale })
    lamps.push({ side: 1, x: 50 + (halfWidth + 3), y, scale })
  }
  return lamps
}

function buildBursts(): BurstSpec[] {
  const spots: [number, number][] = [
    [18, 22],
    [82, 20],
    [50, 12],
    [30, 34],
    [72, 36],
    [50, 28],
  ]
  return spots.map(([x, y], i) => ({ x, y, color: FIREWORK_COLORS[i % FIREWORK_COLORS.length], at: 4.0 + i * 0.9 }))
}

/**
 * The Baarat, opened from the timeline's Baarat icon. The ghodi approaches along a road of lamps:
 *  1. Timeline fades back and the Baarat icon glows. The venue background dims to warm dusk.
 *  2. A road appears, with diya lamps on both sides that light one by one, from far to near.
 *  3. The ghodi leaves the icon, grows into the centre, then walks toward the viewer.
 *  4. Each dhol beat sends a gold ring out from the ghodi and flickers the lamps.
 *  5. Canvas fireworks burst in gold, crimson and saffron, with petals falling in front.
 *  6. The overlay holds briefly, then returns to the timeline on its own.
 * Skip jumps to the end. Reduced motion shows the end state directly.
 */
export default function BaaratArrival({ from, onClose }: Props) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const { setTrackOverride } = useExperience()
  const [lamps] = useState(buildLamps)
  const [bursts] = useState(buildBursts)

  const root = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const road = useRef<HTMLDivElement>(null)
  const lampEls = useRef<(HTMLDivElement | null)[]>([])
  const aura = useRef<HTMLDivElement>(null)
  const ringEls = useRef<(HTMLDivElement | null)[]>([])
  const ghodi = useRef<HTMLImageElement>(null)
  const dhol = useRef<HTMLImageElement>(null)
  const truck = useRef<HTMLImageElement>(null)
  const baraati = useRef<HTMLImageElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const loops = useRef<gsap.core.Tween[]>([])
  const beatLoop = useRef<gsap.core.Tween | null>(null)
  const holdTimer = useRef<number | null>(null)
  const closing = useRef(false)

  // Festive track plays for the whole procession.
  useEffect(() => {
    setTrackOverride('celebration')
    return () => setTrackOverride(null)
  }, [setTrackOverride])

  // Main sequence. Runs once per mount; the parent remounts it for replay.
  useEffect(() => {
    const el = root.current
    const bg = backdrop.current
    const roadEl = road.current
    const horse = ghodi.current
    const auraEl = aura.current
    const dholEl = dhol.current
    const baraatiEl = baraati.current
    const truckEl = truck.current
    const lit = lampEls.current.filter((n): n is HTMLDivElement => !!n)
    const rings = ringEls.current.filter((n): n is HTMLDivElement => !!n)
    if (!el || !bg || !roadEl || !horse || !auraEl) return

    const vw = window.innerWidth
    const vh = window.innerHeight
    const W = Math.min(vw * 0.42, 260)
    const H = W * GHODI_RATIO
    // The ghodi stands at the centre of the road, with its feet at 86% of the screen height
    const target = { left: (vw - W) / 2, top: vh * 0.86 - H, width: W, height: H }
    const start = from
      ? { left: from.left, top: from.top, width: from.width, height: from.height }
      : { left: vw / 2 - 40, top: vh / 2 - 40, width: 80, height: 80 }

    const others = Array.from(document.querySelectorAll<HTMLElement>('[data-event-id]')).filter((n) => n.dataset.eventId !== 'baarat')
    const originalIcon = document.querySelector<HTMLElement>('[data-event-id="baarat"] img')
    const iconTargets = originalIcon ? [originalIcon] : []
    const restoreTimeline = () => {
      gsap.to(others, { opacity: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity' })
      if (originalIcon) gsap.set(originalIcon, { clearProps: 'opacity,filter' })
    }
    const killLoops = () => {
      loops.current.forEach((x) => x.kill())
      loops.current = []
      beatLoop.current?.kill()
      beatLoop.current = null
    }

    // Starting positions: the ghodi sits on the timeline icon; the road, lamps and aura are hidden
    gsap.set(horse, { ...start, transformOrigin: 'center bottom', opacity: 1 })
    gsap.set(bg, { clipPath: 'inset(0% 0% 100% 0%)' })
    gsap.set(roadEl, { opacity: 0 })
    gsap.set(lit, { opacity: 0.15 })
    gsap.set(auraEl, { opacity: 0 })
    gsap.set(rings, { opacity: 0, scale: 0.4 })
    if (dholEl) gsap.set(dholEl, { opacity: 0 })
    if (baraatiEl) gsap.set(baraatiEl, { opacity: 0 })
    if (truckEl) gsap.set(truckEl, { opacity: 0, x: '60vw' })

    // The beat: a gold ring out from the ghodi, the aura swells, the lamps flicker
    let ringIndex = 0
    const beat = () => {
      const ring = rings[ringIndex % rings.length]
      ringIndex += 1
      if (ring) gsap.fromTo(ring, { scale: 0.4, opacity: 0.9 }, { scale: 2.4, opacity: 0, duration: 1.1, ease: 'power2.out', overwrite: 'auto' })
      gsap.fromTo(auraEl, { scale: 1 }, { scale: 1.12, duration: 0.12, yoyo: true, repeat: 1, ease: 'sine.inOut', overwrite: 'auto' })
      gsap.to(lit, { opacity: 0.65, duration: 0.08, yoyo: true, repeat: 1, ease: 'sine.inOut', overwrite: 'auto' })
      // The truck's lights pulse brighter on the beat, with a small bounce
      if (truckEl) {
        gsap.fromTo(truckEl, { filter: 'brightness(1)' }, { filter: 'brightness(1.3)', duration: 0.1, yoyo: true, repeat: 1, ease: 'sine.inOut', overwrite: 'auto' })
        gsap.fromTo(truckEl, { y: 0 }, { y: -4, duration: 0.1, yoyo: true, repeat: 1, ease: 'sine.inOut', overwrite: 'auto' })
      }
    }

    if (reduced) {
      gsap.set(bg, { clipPath: 'inset(0% 0% 0% 0%)' })
      gsap.set(roadEl, { opacity: 1 })
      gsap.set(lit, { opacity: 1 })
      gsap.set(horse, { ...target })
      gsap.set(auraEl, { opacity: 0.8 })
      if (dholEl) gsap.set(dholEl, { opacity: 1 })
      if (baraatiEl) gsap.set(baraatiEl, { opacity: 1 })
      if (truckEl) gsap.set(truckEl, { opacity: 1, x: 0 })
      holdTimer.current = window.setTimeout(close, 1500)
      return () => {
        if (holdTimer.current) window.clearTimeout(holdTimer.current)
        restoreTimeline()
        killLoops()
      }
    }

    const tl = gsap.timeline()
    tlRef.current = tl
    tl
      // 1. Timeline fades back and the Baarat icon glows; the venue dims to warm dusk
      .to(bg, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power2.inOut' }, 0)
      .to(others, { opacity: 0.25, duration: 0.9, ease: 'power2.out' }, 0)
      .to(iconTargets, { filter: 'drop-shadow(0 0 22px rgba(255,190,80,1)) drop-shadow(0 0 40px rgba(230,57,70,0.6))', duration: 0.7, ease: 'power2.out' }, 0.1)
      .set(iconTargets, { opacity: 0 }, 0.95)
      // 2. The road appears, then the lamps light one by one, far to near
      .to(roadEl, { opacity: 1, duration: 0.9, ease: 'power1.out' }, 0.9)
      .to(lit, { opacity: 1, duration: 0.35, stagger: 0.22, ease: 'power1.out' }, 1.2)
      // 3. The ghodi grows out of the icon and onto the road
      .to(horse, { ...target, duration: 1.6, ease: 'power3.inOut' }, 1.4)
      .to(auraEl, { opacity: 0.85, duration: 1.0, ease: 'sine.out' }, 2.4)
      .to([dholEl, baraatiEl].filter((n): n is HTMLImageElement => !!n), { opacity: 1, duration: 1.0, ease: 'power1.out' }, 2.8)
      // The DJ truck rolls in from the right and stops at the lower right, with a small suspension bounce
      .to(truckEl ? [truckEl] : [], { opacity: 1, x: 0, duration: 1.8, ease: 'power3.out' }, 2.6)
      .to(truckEl ? [truckEl] : [], { y: -6, duration: 0.12, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 4.4)
      // 4. It walks toward the viewer: it grows slowly, with its feet fixed on the road
      .to(horse, { scale: 1.35, duration: 6, ease: 'power1.inOut' }, WALK_AT)
      // 5. Fireworks are drawn by the canvas component, which starts at mount. Petals fall in front.
      // 6. Hold briefly, then return to the timeline on its own
      .call(
        () => {
          holdTimer.current = window.setTimeout(close, 3500)
        },
        undefined,
        7.0,
      )

    // Walking bob and the dhol beat, started once the ghodi is on the road
    loops.current.push(gsap.to(horse, { y: -8, duration: BEAT_SECONDS * 2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: WALK_AT }))
    beatLoop.current = gsap.to({}, { duration: BEAT_SECONDS, repeat: -1, delay: WALK_AT, onRepeat: beat })

    return () => {
      tl.kill()
      tlRef.current = null
      killLoops()
      if (holdTimer.current) window.clearTimeout(holdTimer.current)
      restoreTimeline()
    }
    // The sequence depends on the start position and reduced motion; the other values are fixed on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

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

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={t('baarat.title')} className="fixed inset-0 z-[45] overflow-hidden bg-transparent text-cream">
      {/* Warm dusk from the top, over the unchanged venue background */}
      <div
        ref={backdrop}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ clipPath: 'inset(0% 0% 100% 0%)', background: 'linear-gradient(to bottom, rgba(92,10,20,0.88) 0%, rgba(40,6,10,0.7) 50%, rgba(0,0,0,0.35) 100%)' }}
      />

      {/* The road: a dark trapezoid from the horizon down to the bottom edge */}
      <div
        ref={road}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2]"
        style={{
          top: '42%',
          clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)',
          background: 'linear-gradient(to bottom, rgba(120,20,30,0.35) 0%, rgba(30,4,8,0.75) 60%, rgba(0,0,0,0.9) 100%)',
        }}
      />

      {/* Diya lamps along both edges of the road */}
      {lamps.map((l, i) => (
        <div
          key={i}
          ref={(n) => {
            lampEls.current[i] = n
          }}
          aria-hidden="true"
          className="pointer-events-none absolute z-[3] h-[26px] w-[22px]"
          style={{ left: `${l.x}%`, top: `${l.y}%`, transform: `translate(-50%, -100%) scale(${l.scale})`, transformOrigin: 'center bottom' }}
        >
          <svg viewBox="0 0 22 26" width="100%" height="100%" style={{ overflow: 'visible', filter: 'drop-shadow(0 0 6px rgba(255,170,60,0.9))' }}>
            <ellipse cx="11" cy="20" rx="9" ry="4" fill="#c97a1a" />
            <path d="M11 2 C14 7 14 11 11 15 C8 11 8 7 11 2 Z" fill="#ffd166" />
            <circle cx="11" cy="12" r="3" fill="#fff3c4" />
          </svg>
        </div>
      ))}

      {/* Golden aura under the ghodi, and the rings that go out on each beat */}
      <div
        ref={aura}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 bottom-[10%] z-[3] h-[min(60vw,320px)] w-[min(60vw,320px)] -translate-x-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,209,102,0.55) 0%, rgba(230,57,70,0.2) 45%, rgba(0,0,0,0) 72%)' }}
      />
      {Array.from({ length: RING_COUNT }, (_, i) => (
        <div
          key={i}
          ref={(n) => {
            ringEls.current[i] = n
          }}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 bottom-[12%] z-[3] h-[min(40vw,200px)] w-[min(40vw,200px)] -translate-x-1/2 rounded-full border-2 border-gold"
          style={{ boxShadow: '0 0 14px rgba(255,209,102,0.7)' }}
        />
      ))}

      <GoldenParticles color="255,209,102" density={0.6} />
      {!reduced && <FlowerShower variant="ambient" count={10} />}
      {!reduced && <Fireworks bursts={bursts} />}

      {/* The ghodi: the Baarat icon artwork, which starts from its timeline position */}
      <img
        ref={ghodi}
        src={publicUrl(baaratAssets.ghodi)}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="pointer-events-none absolute z-[5] select-none object-contain"
        style={{ filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.6))' }}
      />

      {/* DJ truck: rolls in from the right and stops beside the ghodi. Its edges are feathered into the dusk. */}
      <img
        ref={truck}
        src={publicUrl(baaratAssets.djTruck)}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
        className="pointer-events-none absolute bottom-[4%] right-[2%] z-[4] h-auto w-[min(50vw,280px)] select-none object-contain opacity-0"
        style={{
          WebkitMaskImage: 'radial-gradient(ellipse 62% 62% at 50% 55%, #000 62%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 62% 62% at 50% 55%, #000 62%, transparent 100%)',
        }}
      />

      {/* Dhol and baraati: slots, shown once the images are supplied */}
      {!reduced && (
        <>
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
            className="pointer-events-none absolute bottom-[6%] left-[6%] z-[5] h-[min(40vh,300px)] w-auto select-none object-contain opacity-0"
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
            className="pointer-events-none absolute bottom-[6%] right-[6%] z-[5] h-[min(40vh,300px)] w-auto select-none object-contain opacity-0"
          />
        </>
      )}

      {/* Skip / close */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
        <button type="button" onClick={skip} className="min-h-11 rounded-full border border-gold/60 bg-black/40 px-4 text-sm text-cream focus-visible:outline-2 focus-visible:outline-gold">
          {t('baarat.skip')}
        </button>
        <button type="button" onClick={close} aria-label={t('baarat.close')} className="flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 px-3 text-cream focus-visible:outline-2 focus-visible:outline-gold">
          ✕
        </button>
      </div>
    </div>
  )
}
