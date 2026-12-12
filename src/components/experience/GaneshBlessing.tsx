import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { ganeshBlessing } from '../../config/blessing'
import { publicUrl } from '../../config/assets'
import { templeBellsSrc } from '../../config/audio'
import { audio } from '../../audio/audioEngine'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import FlowerShower from './FlowerShower'
import GoldenParticles from './GoldenParticles'

export interface IdolStart {
  left: number
  top: number
  width: number
  height: number
}

type Stage = 'enlarge' | 'appear' | 'ready' | 'blessing' | 'final'

interface Props {
  /** Where the timeline idol sits right now, so the enlargement starts from it. */
  from: IdolStart | null
  onClose: () => void
  onReplay: () => void
}

/**
 * Full-screen Lord Ganesha blessing. Sequence:
 *  1. The screen darkens and the timeline idol grows into the centre on a golden light.
 *  2. A lotus throne, halo and diyas appear, and the portrait is shown.
 *  3. "Tap to receive blessings": palm glow, rays, petals, Om, bell, golden flash.
 *  4. The final message, with Continue to celebrations.
 * Skip jumps straight to the final state. Reduced motion skips the animation.
 */
export default function GaneshBlessing({ from, onClose, onReplay }: Props) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const [stage, setStage] = useState<Stage>('enlarge')
  const [portraitOk, setPortraitOk] = useState(true)
  const [burst, setBurst] = useState(0)
  const [leaving, setLeaving] = useState(false)

  const root = useRef<HTMLDivElement>(null)
  const dim = useRef<HTMLDivElement>(null)
  const light = useRef<HTMLDivElement>(null)
  const idol = useRef<HTMLDivElement>(null)
  const throne = useRef<HTMLDivElement>(null)
  const halo = useRef<HTMLDivElement>(null)
  const texts = useRef<HTMLDivElement>(null)
  const palm = useRef<HTMLDivElement>(null)
  const rays = useRef<HTMLDivElement>(null)
  const flash = useRef<HTMLDivElement>(null)
  const om = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  const image = portraitOk ? publicUrl(ganeshBlessing.portrait) : publicUrl(ganeshBlessing.fallback)

  // Final size and position of the idol on screen (centred, upper-middle).
  function target() {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const w = Math.min(vw * 0.72, vh * 0.48, 460)
    const h = w * 1.18
    return { width: w, height: h, left: (vw - w) / 2, top: Math.max(56, vh * 0.12) }
  }

  // Run the entrance once on mount.
  useEffect(() => {
    const dimEl = dim.current, lightEl = light.current, idolEl = idol.current, throneEl = throne.current, haloEl = halo.current, textEl = texts.current
    if (!dimEl || !lightEl || !idolEl || !throneEl || !haloEl || !textEl) return
    const end = target()

    if (reduced) {
      gsap.set(dimEl, { opacity: 0.85 })
      gsap.set(lightEl, { opacity: 1 })
      gsap.set(idolEl, end)
      gsap.set([throneEl, haloEl, textEl], { opacity: 1 })
      setStage('final')
      return
    }

    gsap.set(idolEl, from ?? { left: end.left + end.width * 0.4, top: end.top + end.height * 0.4, width: end.width * 0.2, height: end.height * 0.2 })
    const timeline = gsap.timeline({ onComplete: () => setStage((s) => (s === 'enlarge' || s === 'appear' ? 'ready' : s)) })
    timeline
      .to(dimEl, { opacity: 0.86, duration: 1.2, ease: 'power1.out' }, 0)
      .to(lightEl, { opacity: 1, scale: 1.15, duration: 1.8, ease: 'power2.out' }, 0.3)
      .to(idolEl, { ...end, duration: 2.0, ease: 'power3.inOut' }, 0.4)
      .add(() => setStage('appear'), 2.2)
      .to(throneEl, { opacity: 1, duration: 1.1, ease: 'power1.out' }, 2.2)
      .to(haloEl, { opacity: 1, scale: 1, duration: 1.2, ease: 'power1.out' }, 2.6)
      .to(textEl, { opacity: 1, duration: 1.0, ease: 'power1.out' }, 3.0)
    tl.current = timeline
    return () => {
      timeline.kill()
    }
    // Entrance runs once per mount. Replay remounts the component via key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The blessing plays by itself once Ganesha is in place.
  useEffect(() => {
    if (stage !== 'ready' || reduced) return
    const id = window.setTimeout(runBlessing, 900)
    return () => window.clearTimeout(id)
    // runBlessing reads only refs and stable setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, reduced])

  function runBlessing() {
    if (tl.current && tl.current.isActive()) return
    setStage('blessing')
    audio.playSfx(templeBellsSrc, 0.7)
    setBurst((b) => b + 1)
    const seq = gsap.timeline({ onComplete: () => setStage('final') })
    seq
      .fromTo(palm.current, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1.6, duration: 0.9, ease: 'power2.out' }, 0)
      .fromTo(rays.current, { opacity: 0, rotation: 0 }, { opacity: 0.8, rotation: 45, duration: 2.6, ease: 'power1.out' }, 0.2)
      .fromTo(flash.current, { opacity: 0 }, { opacity: 0.4, duration: 0.7, ease: 'power2.out' }, 0.4)
      .to(flash.current, { opacity: 0, duration: 1.2, ease: 'power2.in' }, 1.1)
      .fromTo(om.current, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.3)' }, 0.9)
      .to(om.current, { opacity: 0, duration: 0.8, ease: 'power1.in' }, 2.6)
      .to(palm.current, { opacity: 0.4, duration: 1.2 }, 2.4)
    tl.current = seq
  }

  // Skip: finish everything at once.
  function onSkip() {
    tl.current?.kill()
    const end = target()
    if (light.current) gsap.set(light.current, { opacity: 1, scale: 1.15 })
    if (idol.current) gsap.set(idol.current, end)
    if (throne.current) gsap.set(throne.current, { opacity: 1 })
    if (halo.current) gsap.set(halo.current, { opacity: 1, scale: 1 })
    if (texts.current) gsap.set(texts.current, { opacity: 1 })
    if (om.current) gsap.set(om.current, { opacity: 0 })
    if (flash.current) gsap.set(flash.current, { opacity: 0 })
    setStage('final')
  }

  // Continue: fade Ganesha away, then return to the timeline.
  function onContinue() {
    if (leaving) return
    setLeaving(true)
    if (reduced || !root.current) {
      onClose()
      return
    }
    gsap.to(root.current, { opacity: 0, duration: 1.1, ease: 'power2.in', onComplete: onClose })
  }

  const showFinal = stage === 'final'

  // After the final message has been shown, return to the timeline by default. No button needed.
  useEffect(() => {
    if (!showFinal) return
    const id = window.setTimeout(onContinue, reduced ? 1500 : 3500)
    return () => window.clearTimeout(id)
    // onContinue is recreated each render; the timer only needs to start once per final stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFinal, reduced])
  const showBlessText = stage === 'appear' || stage === 'ready' || stage === 'blessing' || stage === 'final'

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="blessing-title"
      className="fixed inset-0 z-[45] overflow-hidden"
      style={{
        // Same background as the timeline: the venue photo, cover-fitted, with the same maroon tint and no extra blur
        backgroundImage: `linear-gradient(rgba(74,12,23,0.45), rgba(74,12,23,0.45)), url(${publicUrl('images/venue-overview.png')})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Dim layer kept for the reveal timing; transparent so the timeline background stays visible */}
      <div ref={dim} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0" />
      {/* Golden light behind the idol */}
      <div
        ref={light}
        aria-hidden="true"
        className="absolute left-1/2 top-[40%] h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
        style={{ background: 'radial-gradient(circle, rgba(255,246,200,0.85) 0%, rgba(255,201,77,0.45) 22%, rgba(122,31,43,0) 60%)' }}
      />
      <GoldenParticles color="255,217,122" density={0.9} />
      {stage !== 'blessing' && <FlowerShower variant="ambient" count={14} rose />}
      <FlowerShower variant="burst" burstKey={burst} count={48} rose />

      {/* Idol: starts at the timeline position and grows to the centre */}
      <div ref={idol} className="absolute" style={{ left: 0, top: 0, width: 0, height: 0 }}>
        <div className="relative h-full w-full">
          {/* Lotus throne */}
          <div ref={throne} aria-hidden="true" className="absolute -bottom-[6%] left-1/2 h-[30%] w-[130%] -translate-x-1/2 opacity-0">
            <LotusThrone />
          </div>
          {/* Halo behind the head */}
          <div
            ref={halo}
            aria-hidden="true"
            className="absolute h-[62%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
            style={{ left: `${ganeshBlessing.head.x}%`, top: `${ganeshBlessing.head.y}%`, background: 'radial-gradient(circle, rgba(255,250,215,0.95) 0%, rgba(255,211,77,0.5) 40%, rgba(255,211,77,0) 70%)' }}
          />
          {/* Diyas on both sides of the throne */}
          <Diya side="left" />
          <Diya side="right" />
          <img
            src={image}
            alt=""
            draggable={false}
            decoding="async"
            onError={() => setPortraitOk(false)}
            className="absolute inset-0 h-full w-full select-none object-contain"
            style={{ filter: 'drop-shadow(0 0 28px rgba(255,211,77,0.55))' }}
          />
          {/* Glow on the blessing palm */}
          <div
            ref={palm}
            aria-hidden="true"
            className="pointer-events-none absolute h-[18%] w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
            style={{ left: `${ganeshBlessing.palm.x}%`, top: `${ganeshBlessing.palm.y}%`, background: 'radial-gradient(circle, #fffbe6 0%, #ffd34d 35%, rgba(255,211,77,0) 70%)' }}
          />
          {/* Golden rays from the palm */}
          <div
            ref={rays}
            aria-hidden="true"
            className="pointer-events-none absolute h-[160%] w-[160%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
            style={{ left: `${ganeshBlessing.palm.x}%`, top: `${ganeshBlessing.palm.y}%`, background: 'repeating-conic-gradient(from 0deg, rgba(255,240,180,0.55) 0deg 6deg, rgba(255,240,180,0) 6deg 18deg)', maskImage: 'radial-gradient(circle, #000 20%, transparent 70%)' }}
          />
        </div>
      </div>

      {/* Golden flash across the whole screen during the blessing */}
      <div ref={flash} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0" style={{ background: 'radial-gradient(circle, #fffbe6 0%, #ffd34d 45%, rgba(255,211,77,0) 100%)' }} />

      {/* Om, shown briefly */}
      <div ref={om} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2 font-serif text-[clamp(4rem,14vmin,7rem)] opacity-0" style={{ color: '#fff3c4', textShadow: '0 0 24px #ffd34d' }}>
        ॐ
      </div>

      {/* Close / skip */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-3 pt-[max(env(safe-area-inset-top),0.5rem)]">
        {!showFinal ? (
          <button type="button" onClick={onSkip} className="min-h-11 rounded-full border border-gold/60 bg-black/40 px-4 text-sm text-cream focus-visible:outline-2 focus-visible:outline-gold">
            {t('blessing.skip')}
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={onContinue} aria-label={t('blessing.close')} className="flex h-11 min-w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 px-3 text-cream focus-visible:outline-2 focus-visible:outline-gold">
          ✕
        </button>
      </div>

      {/* Text and actions */}
      <div ref={texts} className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] text-center opacity-0" style={{ color: '#fff3d6' }}>
        {showBlessText && !showFinal && (
          <>
            <p className="font-serif text-[clamp(0.95rem,2.6vmin,1.2rem)]" style={{ color: '#ffe9a8' }}>{t('blessing.shlok')}</p>
            <h2 id="blessing-title" className="font-serif text-[clamp(1.2rem,3.6vmin,1.6rem)]" style={{ color: '#fff3d6' }}>{t('blessing.withDivine')}</h2>
            <p className="max-w-md text-[clamp(0.85rem,2.3vmin,1rem)] leading-relaxed text-cream/90">{t('blessing.may')}</p>
          </>
        )}
        {showFinal && (
          <>
            <h2 id="blessing-title" className="font-serif text-[clamp(1.5rem,5vmin,2.2rem)]" style={{ color: '#ffe9a8' }}>{t('blessing.final')}</h2>
            <p className="max-w-md text-[clamp(0.9rem,2.5vmin,1.05rem)] leading-relaxed text-cream/90">{t('blessing.finalLine')}</p>
            <button type="button" onClick={onReplay} className="min-h-11 text-sm underline underline-offset-4 text-cream/90 focus-visible:outline-2 focus-visible:outline-gold">
              {t('blessing.replay')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/** Lotus throne drawn in SVG, under the idol. */
function LotusThrone() {
  const petals = [-52, -26, 0, 26, 52]
  return (
    <svg viewBox="0 0 400 120" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="lotus-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe9a8" />
          <stop offset="60%" stopColor="#e0a030" />
          <stop offset="100%" stopColor="#8a5a14" />
        </linearGradient>
      </defs>
      {petals.map((deg) => (
        <ellipse key={deg} cx="200" cy="100" rx="34" ry="78" fill="url(#lotus-gold)" opacity="0.9" transform={`rotate(${deg} 200 110)`} />
      ))}
      <ellipse cx="200" cy="106" rx="150" ry="14" fill="#c98a1a" opacity="0.9" />
    </svg>
  )
}

/** A flickering diya (oil lamp) beside the throne. */
function Diya({ side }: { side: 'left' | 'right' }) {
  return (
    <div aria-hidden="true" className={`diya-flicker absolute bottom-[4%] h-[9%] w-[9%] ${side === 'left' ? 'left-[-4%]' : 'right-[-4%]'}`}>
      <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, #fff6c8 0%, #ffb703 40%, rgba(255,183,3,0) 72%)' }} />
    </div>
  )
}
