import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { preloadImage } from '../config/assets'

const MAX_WAIT_MS = 4000

/**
 * Holds the first paint until the critical assets are ready, with a hard
 * 4-second cap so guests are never stuck. With no critical assets it renders
 * children immediately.
 */
export default function LoadingScreen({ assets, children }: { assets: string[]; children: ReactNode }) {
  const { t } = useTranslation()
  const [ready, setReady] = useState(assets.length === 0)
  const [loaded, setLoaded] = useState(0)

  useEffect(() => {
    if (assets.length === 0) return
    let done = false
    const finish = () => {
      if (!done) {
        done = true
        setReady(true)
      }
    }
    const timer = window.setTimeout(finish, MAX_WAIT_MS)
    Promise.all(
      assets.map((path) =>
        preloadImage(path).then(() => setLoaded((n) => n + 1)),
      ),
    ).then(finish)
    return () => window.clearTimeout(timer)
  }, [assets])

  if (ready) return children

  const pct = Math.round((loaded / assets.length) * 100)
  return (
    <div role="status" className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#4a0c17] text-[#fff3d6]">
      <p className="font-serif text-lg">{t('loading.preparing')}</p>
      <div className="h-1 w-48 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
        <div className="h-full bg-[#f2b233] transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
