import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { couple } from '../data/event'
import { asLang, pick } from '../lib/localize'
import { whatsAppShareUrl } from '../lib/share'
import {
  loadLocalSongRequests,
  removeLocalSongRequest,
  submitSongRequest,
  type SongRequestRecord,
} from '../services/api'

const MOMENTS = ['baraat', 'sangeet', 'haldi', 'mehendi', 'reception', 'other'] as const

export default function SongRequests() {
  const { t, i18n } = useTranslation()
  const lang = asLang(i18n.language)
  const [name, setName] = useState('')
  const [song, setSong] = useState('')
  const [moment, setMoment] = useState('')
  const [dedication, setDedication] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [list, setList] = useState<SongRequestRecord[]>(() => loadLocalSongRequests())

  async function onAdd(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !song.trim()) {
      setError(t('songs.required'))
      return
    }
    setError(null)
    const record = await submitSongRequest({
      name: name.trim(),
      song: song.trim(),
      moment: moment || t(`songs.moments.other`),
      dedication: dedication.trim() || undefined,
    })
    setList((prev) => [...prev, record])
    setSong('')
    setDedication('')
    setNotice(t('songs.added'))
  }

  function onRemove(id: string) {
    setList(removeLocalSongRequest(id))
  }

  const shareText = `${t('songs.title')}: ${song || '—'} — ${pick(couple.groom, lang)} & ${pick(couple.bride, lang)}`

  const inputClass =
    'min-h-11 w-full rounded-lg border border-gold/40 bg-black/35 px-3 text-cream placeholder:text-cream/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold'
  const labelClass = 'mb-1 block text-sm font-medium text-cream'

  return (
    <section id="songs" aria-labelledby="songs-title" className="text-center">
      <h2 id="songs-title" className="font-serif text-3xl tracking-wide" style={{ color: '#ffe9a8' }}>
        {t('songs.title')}
      </h2>
      <div aria-hidden="true" className="mx-auto mt-3 h-px w-16 bg-gold/70" />
      <p className="mt-3 text-sm text-cream/90">{t('songs.intro')}</p>

      <form onSubmit={onAdd} noValidate className="mt-6 space-y-4 text-left">
        <div>
          <label htmlFor="song-name" className={labelClass}>{t('songs.name')}</label>
          <input id="song-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="song-title" className={labelClass}>{t('songs.song')}</label>
          <input id="song-title" className={inputClass} value={song} onChange={(e) => setSong(e.target.value)} />
        </div>
        <div>
          <label htmlFor="song-moment" className={labelClass}>{t('songs.moment')}</label>
          <select id="song-moment" className={inputClass} value={moment} onChange={(e) => setMoment(e.target.value)}>
            <option value="">{t('songs.momentPlaceholder')}</option>
            {MOMENTS.map((m) => (
              <option key={m} value={t(`songs.moments.${m}`)}>
                {t(`songs.moments.${m}`)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="song-dedication" className={labelClass}>{t('songs.dedication')}</label>
          <textarea id="song-dedication" rows={3} className={`${inputClass} py-2`} value={dedication} onChange={(e) => setDedication(e.target.value)} />
        </div>

        {error && <p role="alert" className="text-sm font-medium text-red-300">{error}</p>}
        {notice && !error && <p role="status" className="text-sm font-medium text-green-300">{notice}</p>}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="submit" className="min-h-11 flex-1 rounded-full px-5 font-semibold shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" style={{ background: '#e0b04a', color: '#2b1a05' }}>
            {t('songs.addToList')}
          </button>
          <a
            href={whatsAppShareUrl(shareText)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#1f7a3d] px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {t('songs.shareWhatsApp')}
          </a>
        </div>
      </form>

      <div className="mt-8 text-left">
        <h3 className="font-semibold text-cream">{t('songs.yourList')}</h3>
        {list.length === 0 ? (
          <p className="mt-2 text-sm text-cream/80">{t('songs.empty')}</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {list.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 rounded-lg border border-gold/30 bg-black/35 p-3">
                <div className="min-w-0">
                  <p className="break-words font-medium text-cream">{r.song}</p>
                  <p className="break-words text-sm text-cream/80">{r.name} · {r.moment}</p>
                  {r.dedication && <p className="break-words text-sm italic text-cream/80">“{r.dedication}”</p>}
                </div>
                <button type="button" onClick={() => onRemove(r.id)} className="min-h-11 shrink-0 px-2 text-sm font-semibold text-[#ffe9a8] underline focus-visible:outline-2 focus-visible:outline-gold">
                  {t('songs.remove')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
