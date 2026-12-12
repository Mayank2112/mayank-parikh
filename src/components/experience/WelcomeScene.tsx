import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { gsap } from 'gsap'
import { useExperience } from '../../experience/ExperienceContext'
import { themes } from '../../config/themes'
import { publicUrl } from '../../config/assets'
import { templeBellsSrc } from '../../config/audio'
import { audio } from '../../audio/audioEngine'
import RoyalDoors from './RoyalDoors'
import GoldenParticles from './GoldenParticles'
import FlowerShower from './FlowerShower'

/**
 * Scene 1: the personalised welcome. Shows the guest's name from the link,
 * then the closed gate. Tapping the gate plays a bell, opens the doors, and
 * moves the camera into the palace.
 */
export default function WelcomeScene() {
  const { t } = useTranslation()
  const { openedGate, start, reducedMotion, transitioning, guestName } = useExperience()
  const theme = themes.royal
  const [opening, setOpening] = useState(false)
  const [burst, setBurst] = useState(0)
  const textRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)

  // Intro: text fades up after the scene settles.
  useEffect(() => {
    if (reducedMotion || !textRef.current) return
    const tl = gsap.from(textRef.current.children, { opacity: 0, y: 18, duration: 1.1, stagger: 0.25, ease: 'power2.out', delay: 0.3 })
    return () => {
      tl.kill()
    }
  }, [reducedMotion])

  // The call to action gently pulses until the guest taps.
  useEffect(() => {
    if (reducedMotion || !hintRef.current) return
    const pulse = gsap.to(hintRef.current, { opacity: 0.45, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    return () => {
      pulse.kill()
    }
  }, [reducedMotion])

  function onTapGate() {
    if (opening || transitioning) return
    start()
    audio.playSfx(templeBellsSrc, 0.6)
    setBurst((b) => b + 1)
    setOpening(true)
  }

  const name = guestName ?? t('welcome.guestDefault')

  return (
    <section aria-labelledby="welcome-title" className="relative h-full w-full overflow-hidden" style={{ background: theme.background, color: theme.text }}>
      {/* Blurred palace behind everything, for depth */}
      <div
        aria-hidden="true"
        className="absolute inset-[-8%] scale-110 blur-2xl brightness-[0.55]"
        style={{ backgroundImage: `url(${publicUrl('images/palace-doors.png')})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black/85" />

      {/* Gate: the whole scene is the tap target so the gate is easy to hit on any phone */}
      <button
        type="button"
        onClick={onTapGate}
        disabled={opening || transitioning}
        aria-label={t('welcome.tapGate')}
        className="absolute inset-0 z-[2] flex cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-gold disabled:cursor-default"
      >
        <RoyalDoors opening={opening} reducedMotion={reducedMotion} onOpened={openedGate} />
      </button>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-b from-black/80 via-black/40 to-transparent" style={{ height: '38%' }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-[24%] bg-gradient-to-t from-black/85 via-black/50 to-transparent" />

      <GoldenParticles color={theme.particle} />
      <FlowerShower variant="ambient" count={12} rose />
      <FlowerShower variant="burst" burstKey={burst} count={40} />

      <div ref={textRef} className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center px-5 pt-[calc(env(safe-area-inset-top)+4.75rem)] text-center">
        <p className="font-serif text-[clamp(0.95rem,2.6vmin,1.25rem)]" style={{ color: theme.muted }}>
          {t('welcome.blessing')}
        </p>
        <p className="mt-2 text-[clamp(0.85rem,2.4vmin,1.05rem)] font-semibold tracking-[0.2em]" style={{ color: theme.muted }}>
          {t('welcome.hello')}
        </p>
        <h1 id="welcome-title" className="mt-1 max-w-full break-words font-serif text-[clamp(1.5rem,5vmin,2.5rem)] leading-tight" style={{ color: '#ffe9a8' }}>
          {name.toUpperCase()}
        </h1>
        <p className="mt-2 text-[clamp(0.85rem,2.3vmin,1rem)] italic" style={{ color: theme.text }}>
          {t('welcome.family')}
        </p>
        <p className="text-[clamp(0.8rem,2.1vmin,0.95rem)]" style={{ color: theme.text }}>
          {t('welcome.invites')}
        </p>
        <p className="mt-1 font-serif text-[clamp(1.1rem,3.6vmin,1.6rem)] tracking-wide" style={{ color: '#ffe9a8' }}>
          {t('welcome.title')}
        </p>
        <p className="mt-2 max-w-xs text-[clamp(0.75rem,2vmin,0.9rem)]" style={{ color: theme.muted }}>
          {t('welcome.message')}
        </p>
      </div>

      <p ref={hintRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-10 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] text-center text-[clamp(0.8rem,2.2vmin,1rem)] font-semibold tracking-[0.18em]" style={{ color: '#ffe9a8' }}>
        {t('welcome.tapGate')}
      </p>
    </section>
  )
}
