import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { findEvent, weddingEvents } from '../config/weddingEvents'
import type { TrackId } from '../config/audio'
import { prefetchImage } from '../config/assets'
import { audio } from '../audio/audioEngine'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { guestNameFromSearch } from '../lib/guest'
import SceneTransition from '../components/experience/SceneTransition'

/** The screens a guest can be on. */
export type View =
  | { kind: 'welcome' }
  | { kind: 'overview' }
  | { kind: 'event'; id: string }
  | { kind: 'details' }

export interface ExperienceValue {
  view: View
  transitioning: boolean
  reducedMotion: boolean
  /** Guest name from ?to=, or null for the default "DEAR GUEST". */
  guestName: string | null
  /** Call on the first user gesture. Starts music (once enabled). Idempotent. */
  start: () => void
  /** Go to a view with the golden flash transition. */
  show: (view: View, opts?: { instant?: boolean }) => void
  /** Camera-through-the-gate finish: welcome to overview. */
  openedGate: () => void
  /** True from the moment the gate opens until the overview has taken it, so the timeline plays once. */
  introPending: boolean
  consumeIntro: () => void
  enterEvent: (id: string) => void
  backToOverview: () => void
  /** Skip the gate animation and go straight to the timeline. */
  skipIntro: () => void
  /** Back to the welcome gate. */
  replay: () => void
  musicOn: boolean
  toggleMusic: () => void
  /** Music track for the current view. */
  track: TrackId
  /** Let a full-screen ceremony set its own track (e.g. dhol for Haldi). Pass null to release. */
  setTrackOverride: (track: TrackId | null) => void
  /** True while the timeline plays its automatic sequence: the top controls and overview buttons hide. */
  autoPlaying: boolean
  setAutoPlaying: (on: boolean) => void
}

const ExperienceContext = createContext<ExperienceValue | null>(null)

/** Which music plays on each screen. */
function trackFor(view: View): TrackId {
  if (view.kind === 'welcome' || view.kind === 'overview') return 'invitation'
  if (view.kind === 'event') return findEvent(view.id)?.music ?? 'celebration'
  if (view.kind === 'details') return 'details'
  return 'celebration'
}

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>({ kind: 'welcome' })
  const [started, setStarted] = useState(false)
  const [musicOn, setMusicOn] = useState(true)
  const [transitioning, setTransitioning] = useState(false)
  const overlayRef = useRef<HTMLDivElement>(null)
  const busyRef = useRef(false)
  const reducedMotion = useReducedMotion()
  // Read once at load: the URL is the guest's personal link.
  const [override, setOverride] = useState<TrackId | null>(null)
  const [autoPlaying, setAutoPlaying] = useState(false)
  const [guestName] = useState(() => guestNameFromSearch(window.location.search))

  const show = useCallback(
    (target: View, opts?: { instant?: boolean }) => {
      if (busyRef.current) return
      const overlay = overlayRef.current
      if (opts?.instant || reducedMotion || !overlay) {
        setView(target)
        return
      }
      busyRef.current = true
      setTransitioning(true)
      gsap
        .timeline({
          onComplete: () => {
            busyRef.current = false
            setTransitioning(false)
          },
        })
        .to(overlay, { opacity: 1, duration: 0.55, ease: 'power2.in' })
        .call(() => setView(target))
        .to(overlay, { opacity: 0, duration: 0.85, ease: 'power2.out' })
    },
    [reducedMotion],
  )

  const start = useCallback(() => setStarted(true), [])

  const [introPending, setIntroPending] = useState(false)
  const openedGate = useCallback(() => {
    setIntroPending(true)
    show({ kind: 'overview' })
  }, [show])
  const consumeIntro = useCallback(() => setIntroPending(false), [])
  const enterEvent = useCallback((id: string) => show({ kind: 'event', id }), [show])
  const backToOverview = useCallback(() => show({ kind: 'overview' }), [show])
  const replay = useCallback(() => show({ kind: 'welcome' }), [show])
  const skipIntro = useCallback(() => {
    setStarted(true)
    show({ kind: 'overview' }, { instant: false })
  }, [show])

  const toggleMusic = useCallback(() => {
    if (!started) {
      setStarted(true)
      setMusicOn(true)
      return
    }
    setMusicOn((on) => !on)
  }, [started])

  // Music: only after the guest has interacted, and only while music is on.
  const track = override ?? trackFor(view)
  useEffect(() => {
    const active = started && musicOn
    audio.setEnabled(active)
    if (active) void audio.play(track)
  }, [started, musicOn, track])

  // Warm the images of the events on the timeline so entering them is instant.
  useEffect(() => {
    if (view.kind !== 'overview') return
    weddingEvents.forEach((e) => e.media?.image && prefetchImage(e.media.image))
  }, [view.kind])

  const value = useMemo<ExperienceValue>(
    () => ({
      view,
      transitioning,
      reducedMotion,
      guestName,
      start,
      show,
      openedGate,
      introPending,
      consumeIntro,
      enterEvent,
      backToOverview,
      skipIntro,
      replay,
      musicOn,
      toggleMusic,
      track,
      setTrackOverride: setOverride,
      autoPlaying,
      setAutoPlaying,
    }),
    [view, transitioning, reducedMotion, guestName, start, show, openedGate, introPending, consumeIntro, enterEvent, backToOverview, skipIntro, replay, musicOn, toggleMusic, track, autoPlaying],
  )

  return (
    <ExperienceContext.Provider value={value}>
      {children}
      <SceneTransition ref={overlayRef} />
    </ExperienceContext.Provider>
  )
}

export function useExperience(): ExperienceValue {
  const ctx = useContext(ExperienceContext)
  if (!ctx) throw new Error('useExperience must be used inside <ExperienceProvider>')
  return ctx
}
