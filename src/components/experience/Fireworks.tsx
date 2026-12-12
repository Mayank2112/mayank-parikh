import { useEffect, useRef } from 'react'

export interface BurstSpec {
  /** Centre of the burst, in % of the screen. */
  x: number
  y: number
  color: string
  /** Seconds after mount when the burst fires. */
  at: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  color: string
  size: number
}

const SPARKS_PER_BURST = 70
const GRAVITY = 90

function rnd(min: number, max: number) {
  return min + Math.random() * (max - min)
}

/**
 * Canvas fireworks. Each burst explodes at its `at` time into sparks with gravity and fading trails.
 * The canvas clears with a translucent fill each frame, which leaves the soft trails.
 */
export default function Fireworks({ bursts }: { bursts: BurstSpec[] }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let sparks: Spark[] = []
    const fired = bursts.map(() => false)
    const start = performance.now()
    let last = start
    let raf = 0

    const explode = (b: BurstSpec) => {
      const w = window.innerWidth
      const h = window.innerHeight
      const cx = (b.x / 100) * w
      const cy = (b.y / 100) * h
      const scale = Math.min(w, h) / 400
      for (let i = 0; i < SPARKS_PER_BURST; i++) {
        const angle = rnd(0, Math.PI * 2)
        const speed = rnd(60, 200) * scale
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          max: rnd(1.2, 2.1),
          color: b.color,
          size: rnd(1.4, 2.8),
        })
      }
    }

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const t = (now - start) / 1000

      bursts.forEach((b, i) => {
        if (!fired[i] && t >= b.at) {
          fired[i] = true
          explode(b)
        }
      })

      // Fade the previous frame slightly, which leaves the trails
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight)
      ctx.globalCompositeOperation = 'lighter'

      sparks = sparks.filter((s) => s.life < s.max)
      for (const s of sparks) {
        s.life += dt
        s.vy += GRAVITY * dt
        s.vx *= 0.985
        s.vy *= 0.985
        s.x += s.vx * dt
        s.y += s.vy * dt
        ctx.globalAlpha = Math.max(0, 1 - s.life / s.max)
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [bursts])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4] h-full w-full" />
}
