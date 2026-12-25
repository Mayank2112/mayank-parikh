import { useInvitationBeats, useGroomName } from './InvitationReveal'

/** Timing in seconds. The keyframes in index.css use no fixed times; each beat's timing is set here. */
const START = 1.0
/** Time per typed letter. */
const LETTER_SECONDS = 0.05
/** Pause after the last word before the names appear. */
const NAMES_DELAY = 0.5
const NAMES_FADE = 0.8
/** How long a beat stays after it is complete. */
const HOLD = 1.4
const BEAT_FADE = 0.5
const GROOM_FADE = 1.8
const GROOM_HOLD = 2.0

/**
 * Splits text into the characters a reader sees (a Devanagari or Gujarati letter with its vowel sign stays together).
 */
function graphemes(text: string): string[] {
  const Segmenter = (Intl as unknown as { Segmenter?: new (locale?: string, o?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter
  if (!Segmenter) return Array.from(text)
  return Array.from(new Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment)
}

interface Timed {
  key: string
  letters: string[]
  names?: string
  start: number
  duration: number
  namesAt: number
}

/** Each beat starts when the previous one has finished, so the lines never overlap. */
function buildTimeline(beats: { key: string; label: string; names?: string }[]): { timed: Timed[]; groomStart: number } {
  let cursor = START
  const timed = beats.map((b) => {
    const letters = graphemes(b.label)
    const lettersEnd = letters.length * LETTER_SECONDS
    const namesAt = lettersEnd + NAMES_DELAY
    const visibleUntil = b.names ? namesAt + NAMES_FADE : lettersEnd
    const duration = visibleUntil + HOLD + BEAT_FADE
    const item: Timed = { key: b.key, letters, names: b.names, start: cursor, duration, namesAt }
    cursor += duration
    return item
  })
  return { timed, groomStart: cursor }
}

/**
 * When the whole introduction has finished and the stage is gone (seconds from the welcome).
 * Depends on the words in the current language, so the welcome passes the same beats it renders with.
 */
export function introEndSeconds(beats: { key: string; label: string; names?: string }[]): number {
  return buildTimeline(beats).groomStart + GROOM_FADE + GROOM_HOLD
}

/**
 * The grand introduction, shown over the dimmed gate: each label is typed one word at a time, then its names
 * appear all at once below it; the next beat follows. Finally the groom's name lands and stays.
 * All CSS keyframes with per-element delays, so it does not depend on the GSAP ticker.
 * Hidden when the guest taps the gate; the parent passes `hidden` for that.
 */
export default function GrandIntroduction({ hidden }: { hidden: boolean }) {
  const beats = useInvitationBeats()
  const groom = useGroomName()
  const { timed, groomStart } = buildTimeline(beats)
  const end = introEndSeconds(beats)

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[11] flex items-center justify-center overflow-hidden px-6 text-center"
      style={hidden ? { opacity: 0, transition: 'opacity 0.8s ease' } : { animation: `grand-fade-out 0.8s ease-in ${end - 0.8}s forwards` }}
    >
      {/* One grid cell: every beat and the name sit in the same place, so nothing shifts */}
      <div className="relative grid w-full max-w-[min(92vw,46rem)] place-items-center">
        {timed.map((b) => (
          <div
            key={b.key}
            className="grand-beat [grid-area:1/1] flex flex-col items-center gap-2"
            style={{ animation: `grand-beat ${b.duration}s linear ${b.start}s both` }}
          >
            <p className="font-serif text-[clamp(1.1rem,4.4vmin,1.9rem)] leading-snug" style={{ color: '#ffe9a8', textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}>
              {b.letters.map((c, i) => (
                <span key={i} className="grand-letter inline-block" style={{ animationDelay: `${b.start + i * LETTER_SECONDS}s` }}>
                  {c === ' ' ? ' ' : c}
                </span>
              ))}
            </p>
            {b.names && (
              <p
                className="grand-names font-serif text-[clamp(1.2rem,5.6vmin,2.4rem)] leading-snug"
                style={{ color: '#ffe9a8', textShadow: '0 0 18px rgba(255,211,77,0.55), 0 2px 12px rgba(0,0,0,0.85)', animationDelay: `${b.start + b.namesAt}s` }}
              >
                {b.names}
              </p>
            )}
          </div>
        ))}
        <p
          className="grand-final [grid-area:1/1] font-serif text-[clamp(2rem,11vmin,5.5rem)] leading-tight"
          style={{ color: '#ffe9a8', textShadow: '0 0 24px rgba(255,211,77,0.6), 0 2px 14px rgba(0,0,0,0.8)', animationDelay: `${groomStart}s` }}
        >
          {groom}
        </p>
      </div>
    </div>
  )
}
