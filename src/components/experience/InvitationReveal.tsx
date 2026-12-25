import { useTranslation } from 'react-i18next'
import { relatives } from '../../data/event'
import { asLang, pick } from '../../lib/localize'

export interface InvitationBeat {
  key: string
  /** The words typed on screen, one at a time. */
  label: string
  /** The names shown all at once on the line below the label. Absent for the opening line. */
  names?: string
}

/** The invitation in order. Labels come from the locale files; names from the relatives data in the guest's language. */
export function useInvitationBeats(): InvitationBeat[] {
  const { t, i18n } = useTranslation()
  const lang = asLang(i18n.language)
  const name = (k: keyof typeof relatives) => pick(relatives[k], lang)
  return [
    { key: 'intro', label: t('invitation.intro') },
    { key: 'grandson', label: t('invitation.grandson'), names: `${name('dadaji')} & ${name('dadiji')}` },
    { key: 'son', label: t('invitation.son'), names: `${name('papa')} & ${name('mummy')}` },
    { key: 'brother', label: t('invitation.brother'), names: name('didiJiju') },
    { key: 'mamu', label: t('invitation.mamu'), names: name('nephew') },
    { key: 'with', label: t('invitation.with') },
    { key: 'daughter', label: t('invitation.daughter'), names: `${name('brideFather')} & ${name('brideMother')}` },
  ]
}

/** The couple's names, shown last and largest: groom and bride together. */
export function useGroomName(): string {
  const { i18n } = useTranslation()
  const lang = asLang(i18n.language)
  return `${pick(relatives.groom, lang)} & ${pick(relatives.brideFull, lang)}`
}

/** The invitation as a plain list, for the Details page and for reduced motion. */
export default function InvitationReveal() {
  const beats = useInvitationBeats()
  const groom = useGroomName()
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {beats.map((b) => (
        <div key={b.key}>
          <p className="font-serif text-[clamp(0.95rem,2.8vmin,1.2rem)] italic" style={{ color: '#ffe9a8', textShadow: '0 1px 10px rgba(0,0,0,0.7)' }}>
            {b.label}
          </p>
          {b.names && (
            <p className="font-serif text-[clamp(1.05rem,3.2vmin,1.4rem)]" style={{ color: '#ffe9a8', textShadow: '0 1px 10px rgba(0,0,0,0.7)' }}>
              {b.names}
            </p>
          )}
        </div>
      ))}
      <p className="font-serif text-[clamp(1.5rem,5vmin,2.2rem)] tracking-wide" style={{ color: '#ffe9a8', textShadow: '0 2px 16px rgba(0,0,0,0.8)' }}>
        {groom}
      </p>
    </div>
  )
}
