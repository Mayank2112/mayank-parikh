import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES, setLanguage } from '../i18n'
import { asLang } from '../lib/localize'

/** A single round button showing the current language. Click it to expand the other choices. */
export default function LanguageToggle() {
  const { t, i18n } = useTranslation()
  const current = asLang(i18n.language)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const currentLabel = LANGUAGES.find((l) => l.code === current)?.label ?? 'EN'

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} role="group" aria-label={t('hero.langLabel')} className="flex h-11 items-center justify-end">
      <div
        className={`flex items-center overflow-hidden rounded-full border border-maroon/40 bg-white/80 transition-[max-width,opacity] duration-300 ease-out ${
          open ? 'max-w-[20rem] opacity-100' : 'max-w-0 border-transparent opacity-0'
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-center gap-1 p-1">
          {LANGUAGES.filter((l) => l.code !== current).map((l) => (
            <button
              key={l.code}
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                setLanguage(l.code)
                setOpen(false)
              }}
              lang={l.code}
              className="min-h-9 min-w-9 whitespace-nowrap rounded-full px-3 text-sm font-semibold text-maroon transition-colors hover:bg-maroon/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t('hero.langLabel')}
        lang={current}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-maroon/40 bg-maroon text-sm font-semibold text-white shadow-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        {currentLabel}
      </button>
    </div>
  )
}
