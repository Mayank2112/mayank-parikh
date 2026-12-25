import { useEffect, useRef, useState, type CSSProperties } from 'react'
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
import InvitationReveal, { useInvitationBeats } from './InvitationReveal'
import GrandIntroduction, { introEndSeconds } from './GrandIntroduction'

/** The greeting at the top fades out at this time (seconds), before the introduction starts. */
const GREETING_FADE_AT = 2.2

/**
 * Scene 1: the personalised welcome. The gate is dimmed and the guest's greeting is shown in gold at the top.
 * The family introduction is typed over the gate, then the groom's name lands. Tapping the gate
 * plays a bell, opens the doors, and moves the camera into the palace.
 */
export default function WelcomeScene() {
  const { t } = useTranslation()
  const { openedGate, start, reducedMotion, transitioning, guestName } = useExperience()
  const theme = themes.royal
  const [opening, setOpening] = useState(false)
  const [burst, setBurst] = useState(0)
  const hintRef = useRef<HTMLParagraphElement>(null)
  const beats = useInvitationBeats()
  const end = introEndSeconds(beats)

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

  // The dim holds while the introduction plays, then lifts to normal once the groom's name has shown.
  // Tapping the gate lifts it at once. Reduced motion keeps the plain dim.
  const dimStyle: CSSProperties | undefined = opening
    ? { opacity: 0, transition: 'opacity 0.8s ease' }
    : reducedMotion
      ? undefined
      : { animation: `grand-fade-out 0.8s ease-in ${end - 0.8}s forwards` }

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
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4] bg-black/50" style={dimStyle} />

      <GoldenParticles color={theme.particle} />
      <FlowerShower variant="ambient" count={12} rose />
      <FlowerShower variant="burst" burstKey={burst} count={40} />

      {/* Greeting: a plain golden HELLO and the guest's name, which fades out before the introduction */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center px-5 pt-[calc(env(safe-area-inset-top)+4.75rem)] text-center"
        style={reducedMotion ? undefined : { animation: `grand-fade-out 0.8s ease-in ${GREETING_FADE_AT}s forwards` }}
      >
        <p className="rise-in font-serif text-[clamp(0.95rem,2.8vmin,1.2rem)] tracking-[0.12em]" style={{ color: '#ffe9a8', animationDelay: '0.1s' }}>
          {t('welcome.ganesh')}
        </p>
        <p className="rise-in mt-3 font-semibold tracking-[0.2em] text-[clamp(0.85rem,2.4vmin,1.05rem)]" style={{ color: '#ffe9a8', animationDelay: '0.3s' }}>
          {t('welcome.hello')}
        </p>
        <h1 id="welcome-title" className="rise-in mt-1 max-w-full break-words font-serif text-[clamp(1.5rem,5vmin,2.5rem)] leading-tight" style={{ color: '#ffe9a8', animationDelay: '0.55s' }}>
          {name.toUpperCase()}
        </h1>
        {reducedMotion && (
          <div className="mt-6 w-full max-w-md px-2" style={{ color: theme.text }}>
            <InvitationReveal />
          </div>
        )}
      </div>

      {/* The typed introduction, over the gate; reduced motion shows the plain list above instead */}
      {!reducedMotion && <GrandIntroduction hidden={opening || transitioning} />}

      <p ref={hintRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-10 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] text-center text-[clamp(0.8rem,2.2vmin,1rem)] font-semibold tracking-[0.18em]" style={{ color: '#ffe9a8' }}>
        {t('welcome.tapGate')}
      </p>
    </section>
  )
}
