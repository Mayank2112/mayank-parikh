import { useEffect, useRef, type RefObject } from 'react'
import { gsap } from 'gsap'
import { publicUrl } from '../../config/assets'

/**
 * Reference gate artwork: 360×652 px.
 * - palace-doors.png: the open gate with the courtyard visible (base layer, seen once the doors swing).
 * - palace-doors-closed.png: the same gate with the doors shut (used for the two door panels).
 * Panel coordinates are in image pixels and converted to % / cq units below.
 */
const IMG_W = 360
const IMG_H = 652
const OPEN_IMAGE = 'images/palace-doors.png'
const CLOSED_IMAGE = 'images/palace-doors-closed.png'
const DOOR_TOP = 270
const DOOR_H = 288
// The two panels meet at the centre seam (x = 183), covering the full gate opening.
const LEFT_DOOR = { x: 103, w: 80 }
const RIGHT_DOOR = { x: 183, w: 79 }

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`
const cqw = (v: number) => `${((v / IMG_W) * 100).toFixed(3)}cqw`
const cqh = (v: number) => `${((v / IMG_H) * 100).toFixed(3)}cqh`

interface Props {
  /** Set true to run the opening sequence. */
  opening: boolean
  reducedMotion: boolean
  /** Fired when the camera has passed through the gate. */
  onOpened: () => void
}

function DoorPanel({
  door,
  side,
  panelRef,
}: {
  door: { x: number; w: number }
  side: 'left' | 'right'
  panelRef: RefObject<HTMLDivElement | null>
}) {
  return (
    <div
      ref={panelRef}
      aria-hidden="true"
      className="absolute z-10"
      style={{
        left: pct(door.x, IMG_W),
        top: pct(DOOR_TOP, IMG_H),
        width: pct(door.w, IMG_W),
        height: pct(DOOR_H, IMG_H),
        backgroundImage: `url(${publicUrl(CLOSED_IMAGE)})`,
        backgroundSize: '100cqw 100cqh',
        backgroundPosition: `-${cqw(door.x)} -${cqh(DOOR_TOP)}`,
        transformOrigin: side === 'left' ? 'left center' : 'right center',
        backfaceVisibility: 'hidden',
        boxShadow: '0 0 18px rgba(255,211,77,0.35)',
      }}
    />
  )
}

/**
 * The royal gate. Starts closed. On tap, the two door panels swing open in
 * opposite directions with CSS 3D perspective, light floods through, and the
 * camera zooms forward through the opening.
 */
export default function RoyalDoors({ opening, reducedMotion, onOpened }: Props) {
  const frameRef = useRef<HTMLDivElement>(null)
  const leftRef = useRef<HTMLDivElement>(null)
  const rightRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const onOpenedRef = useRef(onOpened)

  useEffect(() => {
    onOpenedRef.current = onOpened
  }, [onOpened])

  // Idle: a slow golden glow around the gate.
  useEffect(() => {
    if (opening || reducedMotion || !ringRef.current) return
    const pulse = gsap.to(ringRef.current, { opacity: 0.9, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    return () => {
      pulse.kill()
    }
  }, [opening, reducedMotion])

  // Opening: doors swing, light floods in, camera moves through.
  useEffect(() => {
    if (!opening) return
    if (reducedMotion) {
      onOpenedRef.current()
      return
    }
    const tl = gsap.timeline({ onComplete: () => onOpenedRef.current() })
    tl.to(leftRef.current, { rotateY: -105, duration: 1.9, ease: 'power3.inOut' }, 0)
      .to(rightRef.current, { rotateY: 105, duration: 1.9, ease: 'power3.inOut' }, 0)
      .to(glowRef.current, { opacity: 1, scale: 1.6, duration: 1.5, ease: 'power1.out' }, 0.45)
      .to(frameRef.current, { scale: 3.2, opacity: 0, duration: 1.4, ease: 'power2.in' }, 1.9)
    return () => {
      tl.kill()
    }
  }, [opening, reducedMotion])

  return (
    <div
      ref={frameRef}
      className="relative"
      style={{
        // Fit the artwork's own proportions inside the viewport.
        width: `min(100vw, calc(100vh * ${IMG_W} / ${IMG_H}), calc(100dvh * ${IMG_W} / ${IMG_H}))`,
        aspectRatio: `${IMG_W} / ${IMG_H}`,
        containerType: 'size',
        perspective: '1400px',
        backgroundImage: `url(${publicUrl(OPEN_IMAGE)})`,
        backgroundSize: '100% 100%',
      }}
    >
      {/* Golden light pouring through the gate */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="absolute inset-0 z-0 opacity-0"
        style={{ background: 'radial-gradient(ellipse at 50% 60%, #fffbe6 0%, #ffd34d 30%, rgba(122,31,43,0) 70%)' }}
      />
      {/* Gold glow at the threshold */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="absolute left-[12%] right-[12%] z-[5] h-[6%] rounded-[50%] opacity-60"
        style={{ top: '84%', boxShadow: '0 0 40px 10px rgba(255,211,77,0.5)' }}
      />
      <DoorPanel door={LEFT_DOOR} side="left" panelRef={leftRef} />
      <DoorPanel door={RIGHT_DOOR} side="right" panelRef={rightRef} />
    </div>
  )
}
