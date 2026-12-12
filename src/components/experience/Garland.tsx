const FLOWER_COLORS = ['#ff9f1c', '#f7a600', '#ffb703', '#e85d04', '#ffd166']

interface Props {
  className?: string
  /** Number of marigold blooms across the width. */
  blooms?: number
}

/** A hanging marigold garland drawn in SVG. Gently sways (disabled for reduced motion). */
export default function Garland({ className = '', blooms = 15 }: Props) {
  const W = 1000
  const amp = 22
  const yAt = (x: number) => 40 + amp * Math.sin(x / 150)

  const points = Array.from({ length: 21 }, (_, i) => {
    const x = (i / 20) * W
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${yAt(x).toFixed(1)}`
  }).join(' ')

  return (
    <svg
      viewBox={`0 0 ${W} 90`}
      aria-hidden="true"
      className={`garland w-full ${className}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <path d={points} stroke="#3f7a2b" strokeWidth="4" fill="none" strokeLinecap="round" />
      {Array.from({ length: blooms }, (_, i) => {
        const x = 30 + (i * (W - 60)) / (blooms - 1)
        const y = yAt(x)
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="17" fill={FLOWER_COLORS[i % FLOWER_COLORS.length]} />
            <circle cx={x} cy={y} r="7" fill="#fff0b3" opacity="0.7" />
          </g>
        )
      })}
    </svg>
  )
}
