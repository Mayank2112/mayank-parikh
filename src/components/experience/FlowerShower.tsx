import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useReducedMotion } from '../../hooks/useReducedMotion'

const MARIGOLD = ['#ff9f1c', '#f7a600', '#ffb703', '#e85d04', '#ffd166']
const ROSE = ['#e8a0a8', '#d96b7a', '#f4c2c2', '#c9485b']

interface Props {
  /** Ambient: gentle falling petals, pure CSS. Burst: GSAP shower, fired each time burstKey changes. */
  variant?: 'ambient' | 'burst'
  /** Change this value to trigger a burst. 0 means no burst. */
  burstKey?: number
  count?: number
  /** Use rose petals instead of marigold. */
  rose?: boolean
}

export default function FlowerShower({ variant = 'burst', burstKey = 0, count = 36, rose = false }: Props) {
  const layerRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const colors = rose ? ROSE : MARIGOLD

  useEffect(() => {
    if (variant !== 'burst' || !burstKey || reduced || !layerRef.current) return
    const host = layerRef.current
    const petals: HTMLSpanElement[] = []

    for (let i = 0; i < count; i++) {
      const petal = document.createElement('span')
      petal.className = 'petal'
      petal.style.background = colors[i % colors.length]
      host.appendChild(petal)
      petals.push(petal)
    }

    const height = window.innerHeight
    const width = window.innerWidth
    const tl = gsap.timeline({ onComplete: () => petals.forEach((p) => p.remove()) })

    petals.forEach((petal, i) => {
      gsap.set(petal, {
        left: `${gsap.utils.random(0, 100)}%`,
        top: '-6%',
        rotation: gsap.utils.random(0, 360),
        scale: gsap.utils.random(0.7, 1.25),
      })
      tl.to(
        petal,
        {
          y: height * 1.1,
          x: (gsap.utils.random(-12, 12) / 100) * width,
          rotation: `+=${gsap.utils.random(200, 560)}`,
          opacity: 0,
          duration: gsap.utils.random(2.2, 3.6),
          ease: 'power1.in',
        },
        i * 0.035,
      )
    })

    return () => {
      tl.kill()
      petals.forEach((p) => p.remove())
    }
  }, [burstKey, variant, count, colors, reduced])

  if (variant === 'ambient') {
    if (reduced) return null
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className="petal-fall"
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${-(i * 1.3)}s`,
              animationDuration: `${9 + (i % 5) * 2}s`,
              background: colors[i % colors.length],
            }}
          />
        ))}
      </div>
    )
  }

  return <div ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden" />
}
