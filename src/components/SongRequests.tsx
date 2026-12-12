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
    'min-h-11 w-full rounded-lg border border-ink/30 bg-white px-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold'

  return (
    <section id="songs" aria-labelledby="songs-title" className="mx-auto max-w-xl px-4 py-12">
      <h2 id="songs-title" className="text-center font-serif text-3xl text-maroon">
        {t('songs.title')}
      </h2>
      <p className="mt-3 text-center text-sm text-ink/90">{t('songs.intro')}</p>

      <form onSubmit={onAdd} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="song-name" className="mb-1 block text-sm font-medium text-ink">{t('songs.name')}</label>
          <input id="song-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="song-title" className="mb-1 block text-sm font-medium text-ink">{t('songs.song')}</label>
          <input id="song-title" className={inputClass} value={song} onChange={(e) => setSong(e.target.value)} />
        </div>
        <div>
          <label htmlFor="song-moment" className="mb-1 block text-sm font-medium text-ink">{t('songs.moment')}</label>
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
          <label htmlFor="song-dedication" className="mb-1 block text-sm font-medium text-ink">{t('songs.dedication')}</label>
          <textarea id="song-dedication" rows={3} className="w-full rounded-lg border border-ink/30 bg-white px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold" value={dedication} onChange={(e) => setDedication(e.target.value)} />
        </div>

        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        {notice && !error && <p role="status" className="text-sm font-medium text-green-800">{notice}</p>}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="submit" className="min-h-11 flex-1 rounded-full bg-maroon px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">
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

      <div className="mt-8">
        <h3 className="font-semibold text-ink">{t('songs.yourList')}</h3>
        {list.length === 0 ? (
          <p className="mt-2 text-sm text-ink/80">{t('songs.empty')}</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {list.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 rounded-lg bg-white p-3 shadow-sm">
                <div className="min-w-0">
                  <p className="break-words font-medium text-ink">{r.song}</p>
                  <p className="break-words text-sm text-ink/80">{r.name} · {r.moment}</p>
                  {r.dedication && <p className="break-words text-sm italic text-ink/80">“{r.dedication}”</p>}
                </div>
                <button type="button" onClick={() => onRemove(r.id)} className="min-h-11 shrink-0 px-2 text-sm font-semibold text-maroon underline focus-visible:outline-2 focus-visible:outline-gold">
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
