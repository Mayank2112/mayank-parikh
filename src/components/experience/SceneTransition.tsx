import type { Ref } from 'react'

/** Full-screen golden flash used between scenes. The provider animates its opacity. */
export default function SceneTransition({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] opacity-0"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, #fff6c8 0%, #ffd34d 28%, #b8860b 60%, #4a0c17 100%)',
      }}
    />
  )
}
