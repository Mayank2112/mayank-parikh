import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useReducedMotion } from '../../hooks/useReducedMotion'

/** A soft turmeric wash that spreads from the bowl and settles into a warm glow. */
export default function TurmericSplash({ triggerKey }: { triggerKey: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!triggerKey || !el) return
    if (reduced) {
      gsap.set(el, { opacity: 0.5, scale: 1 })
      return
    }
    const tl = gsap.timeline()
    tl.fromTo(
      el,
      { scale: 0.05, opacity: 0.95 },
      { scale: 1.5, duration: 1.7, ease: 'power2.out' },
    ).to(el, { opacity: 0.5, duration: 1.2, ease: 'sine.out' })
    return () => {
      tl.kill()
    }
  }, [triggerKey, reduced])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-[58%] z-10 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 opacity-0"
      style={{
        background:
          'radial-gradient(closest-side, rgba(255,240,140,0.95), rgba(247,181,0,0.7) 55%, rgba(247,181,0,0) 100%)',
        borderRadius: '48% 52% 45% 55% / 55% 45% 55% 45%',
        filter: 'blur(2px)',
      }}
    />
  )
}
