import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { publicUrl } from '../../config/assets'
import { templeBellsSrc } from '../../config/audio'
import { audio } from '../../audio/audioEngine'
import { useExperience } from '../../experience/ExperienceContext'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'

interface Props {
  /** Called when the ritual ends (or is skipped). The parent opens the Shadi details view. */
  onDone: () => void
}

const EMBERS = Array.from({ length: 14 }, (_, i) => ({ left: 34 + ((i * 37) % 32), size: 3 + (i % 3) }))

/** The Agni: a sacred fire on a brass bowl. Its flame pulses gently. */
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
        <path d="M60 4 C86 40 106 62 102 104 C100 134 82 152 60 154 C38 152 20 134 18 104 C14 62 34 40 60 4 Z" fill="url(#shadi-agni-grad)" />
        <path d="M60 60 C72 84 80 98 78 120 C76 136 68 146 60 146 C52 146 44 136 42 120 C40 98 48 84 60 60 Z" fill="#ffd166" />
      </g>
    </svg>
  )
}

/**
 * Simplified hand illustration. The bride's hand has mehndi lines and gold bangles.
 * The groom's hand (mirrored) wears a red and gold kankan thread at the wrist.
 */
function HandSvg({ variant }: { variant: 'bride' | 'groom' }) {
  const bride = variant === 'bride'
  return (
    <svg
      viewBox="0 0 200 160"
      width="100%"
      aria-hidden="true"
      style={{ overflow: 'visible', transform: bride ? undefined : 'scaleX(-1)', filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.45))' }}
    >
      <path d="M0 58 L72 66 L80 118 L0 128 Z" fill={bride ? '#b3263f' : '#8c1d2b'} />
      <path
        d="M70 60 C92 50 112 58 120 70 L128 80 C132 88 124 96 116 92 L108 100 C104 106 96 104 94 98 L88 106 C82 112 74 104 78 96 Z"
        fill="#f1c9a0"
      />
      {bride ? (
        <>
          <path d="M80 70 q10 6 22 2 M84 82 q12 6 26 0 M88 94 q10 4 20 -2" fill="none" stroke="#7a3b12" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          {[0, 1, 2, 3].map((i) => (
            <ellipse key={i} cx={58 + i * 5} cy="66" rx="2.5" ry="9" fill="none" stroke="#f4c542" strokeWidth="2.5" />
          ))}
        </>
      ) : (
        <>
          <path d="M58 62 q8 10 16 0 t16 0 t16 0" fill="none" stroke="#c1121f" strokeWidth="4" strokeLinecap="round" />
          <path d="M58 62 q8 10 16 0 t16 0 t16 0" fill="none" stroke="#f4c542" strokeWidth="1.5" strokeDasharray="3 3" />
        </>
      )}
    </svg>
  )
}

/**
 * Shadi ritual, played when ENTER CELEBRATION is pressed on the Shadi event:
 *  1. Agni and a warm golden glow come up in the centre while petals drift.
 *  2. Hastmilap: the bride's and groom's hands glide in from each side and join above the fire.
 *  3. Gathbandhan: a crimson and gold scarf sweeps across the joined hands and ties a knot.
 *     A golden burst and rising embers follow, with a soft chime if music is on.
 *  4. The overlay fades and the Shadi details view opens.
 * Skip or ✕ ends it at any moment. Reduced motion never reaches this component.
 */
export default function ShadiRitual({ onDone }: Props) {
  const { t } = useTranslation()
  const { musicOn } = useExperience()

  const root = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const agni = useRef<HTMLDivElement>(null)
  const bride = useRef<HTMLDivElement>(null)
  const groom = useRef<HTMLDivElement>(null)
  const scarf = useRef<SVGGElement>(null)
  const knot = useRef<HTMLDivElement>(null)
  const burst = useRef<HTMLDivElement>(null)
  const capH = useRef<HTMLParagraphElement>(null)
  const capG = useRef<HTMLParagraphElement>(null)
  const emberEls = useRef<(HTMLDivElement | null)[]>([])
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const loops = useRef<gsap.core.Tween[]>([])
  const closing = useRef(false)
  const finishRef = useRef<() => void>(() => {})
  const onDoneRef = useRef(onDone)
  const musicRef = useRef(musicOn)
  onDoneRef.current = onDone
  musicRef.current = musicOn

  useEffect(() => {
    const r = root.current
    const g = glow.current
    const a = agni.current
    const b = bride.current
    const gr = groom.current
    const s = scarf.current
    const k = knot.current
    const bu = burst.current
    const cH = capH.current
    const cG = capG.current
    if (!r || !g || !a || !b || !gr || !s || !k || !bu || !cH || !cG) return

    const vw = window.innerWidth
    const W = Math.min(vw * 0.4, 200)
    const embers = emberEls.current.filter((n): n is HTMLDivElement => !!n)
    const flame = a.querySelector<SVGGElement>('.shadi-flame')
    const scarfPaths = Array.from(s.querySelectorAll<SVGPathElement>('path'))

    // Start states. Centring uses gsap xPercent/yPercent, which overrides the Tailwind translate classes.
    gsap.set([g, k, bu, s], { xPercent: -50, yPercent: -50 })
    gsap.set(g, { scale: 0.3, opacity: 0 })
    gsap.set(a, { xPercent: -50, opacity: 0, scale: 0.6, transformOrigin: '50% 100%' })
    gsap.set([b, gr], { xPercent: -50, yPercent: -50 })
    gsap.set(b, { x: -vw * 0.6, opacity: 0 })
    gsap.set(gr, { x: vw * 0.6, opacity: 0 })
    gsap.set(scarfPaths, { strokeDashoffset: 1 })
    gsap.set(k, { scale: 0, opacity: 0 })
    gsap.set(bu, { scale: 0.2, opacity: 0 })
    gsap.set(embers, { opacity: 0 })
    gsap.set([cH, cG], { opacity: 0 })

    if (flame) {
      loops.current.push(
        gsap.fromTo(flame, { scale: 0.96 }, { scale: 1.05, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 100%' }),
      )
    }

    const tl = gsap.timeline()
    tlRef.current = tl

    // 1. Agni and glow
    tl.fromTo(r, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out' }, 0)
      .to(g, { opacity: 1, scale: 1, duration: 0.9, ease: 'power2.out' }, 0)
      .to(a, { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.2)' }, 0.2)
      // 2. Hastmilap
      .to(b, { x: -W * 0.12, opacity: 1, duration: 1.2, ease: 'power2.out' }, 0.9)
      .to(gr, { x: W * 0.12, opacity: 1, duration: 1.2, ease: 'power2.out' }, 0.9)
      .to(cH, { opacity: 1, duration: 0.4 }, 0.9)
      .to(cH, { opacity: 0, duration: 0.3 }, 2.0)
      // 3. Gathbandhan
      .to(cG, { opacity: 1, duration: 0.4 }, 2.1)
      .fromTo(scarfPaths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'power1.inOut' }, 2.1)
      .call(
        () => {
          if (musicRef.current) audio.playSfx(templeBellsSrc, 0.35)
        },
        [],
        2.9,
      )
      .to(k, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, 2.9)
      .fromTo(bu, { scale: 0.2, opacity: 0.9 }, { scale: 2.4, opacity: 0, duration: 1.0, ease: 'power2.out' }, 2.9)
    if (embers.length) {
      tl.fromTo(embers, { y: 0, opacity: 1 }, { y: -150, opacity: 0, duration: 1.8, stagger: 0.05, ease: 'power1.out' }, 2.9)
    }
    // 4. Reveal the details
    tl.call(() => finishRef.current(), [], 3.2)

    return () => {
      tl.kill()
      loops.current.forEach((x) => x.kill())
      loops.current = []
    }
  }, [])

  function finish() {
    if (closing.current) return
    closing.current = true
    tlRef.current?.kill()
    loops.current.forEach((x) => x.kill())
    loops.current = []
    const r = root.current
    if (!r) {
      onDoneRef.current()
      return
    }
    gsap.to(r, { opacity: 0, duration: 0.6, ease: 'power2.in', onComplete: () => onDoneRef.current() })
  }
  finishRef.current = finish

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={t('shadi.ritualLabel')} className="fixed inset-0 z-[45] overflow-hidden text-cream">
      {/* Same venue background and tint as the timeline. No extra blur. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: `url(${publicUrl('images/venue-overview.png')})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#4a0c17]/45" />

      <div
        ref={glow}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-[90vmin] w-[90vmin] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,236,170,0.85) 0%, rgba(255,190,80,0.4) 35%, rgba(255,190,80,0) 70%)' }}
      />
      <GoldenParticles color="255,217,122" density={0.6} />
      <FlowerShower variant="ambient" count={10} rose />

      {/* Embers rise from the fire */}
      {EMBERS.map((e, i) => (
        <div
          key={i}
          ref={(n) => {
            emberEls.current[i] = n
          }}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full bg-[#ffd166]"
          style={{ left: `${e.left}%`, bottom: '30%', width: e.size, height: e.size, boxShadow: '0 0 8px #ffb347' }}
        />
      ))}

      <div ref={agni} aria-hidden="true" className="pointer-events-none absolute bottom-[22%] left-1/2 w-[min(34vw,150px)]">
        <AgniFlame />
      </div>

      <div ref={bride} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[44%] w-[min(40vw,200px)]">
        <HandSvg variant="bride" />
      </div>
      <div ref={groom} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[44%] w-[min(40vw,200px)]">
        <HandSvg variant="groom" />
      </div>

      {/* Gathbandhan scarf, drawn across the joined hands */}
      <svg aria-hidden="true" viewBox="0 0 400 120" className="pointer-events-none absolute left-1/2 top-[44%] w-[min(88vw,460px)]" style={{ overflow: 'visible' }}>
        <g ref={scarf}>
          <path pathLength={1} strokeDasharray={1} d="M10 60 C 120 15, 280 105, 390 50" fill="none" stroke="#9b1d2a" strokeWidth="16" strokeLinecap="round" />
          <path pathLength={1} strokeDasharray={1} d="M10 60 C 120 15, 280 105, 390 50" fill="none" stroke="#f4c542" strokeWidth="3" />
        </g>
      </svg>

      <div
        ref={knot}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-14 w-14 rounded-full border-2 border-gold"
        style={{ boxShadow: '0 0 24px rgba(255,209,102,0.9)', background: 'radial-gradient(circle, #fff3c4 0%, #e0b04a 45%, rgba(224,176,74,0) 75%)' }}
      />
      <div
        ref={burst}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-[60vmin] w-[60vmin] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,250,220,0.95) 0%, rgba(255,209,102,0.5) 35%, rgba(255,209,102,0) 70%)' }}
      />

      {/* Captions. Both sit in the same slot and crossfade. */}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[70%] h-[3em] text-center font-serif">
        <p ref={capH} className="absolute inset-x-0 top-0 text-[clamp(1.4rem,5vmin,2rem)] tracking-wide" style={{ color: '#ffe9a8', textShadow: '0 0 16px #ffd34d' }}>
          {t('shadi.hastmilap')}
        </p>
        <p ref={capG} className="absolute inset-x-0 top-0 text-[clamp(1.4rem,5vmin,2rem)] tracking-wide" style={{ color: '#ffe9a8', textShadow: '0 0 16px #ffd34d' }}>
          {t('shadi.gathbandhan')}
        </p>
      </div>

      <div className="absolute right-4 top-[calc(env(safe-area-inset-top)+1rem)] z-10 flex gap-2">
        <button
          type="button"
          onClick={() => finishRef.current()}
          className="min-h-11 rounded-full border border-gold/70 bg-black/40 px-4 text-sm font-semibold text-cream focus-visible:outline-2 focus-visible:outline-gold"
        >
          {t('shadi.skip')}
        </button>
        <button
          type="button"
          onClick={() => finishRef.current()}
          aria-label={t('shadi.closeLabel')}
          className="flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 px-3 text-cream focus-visible:outline-2 focus-visible:outline-gold"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
