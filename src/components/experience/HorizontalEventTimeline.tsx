import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { WeddingEvent } from '../../config/weddingEvents'
import EventTimelineCard from './EventTimelineCard'

interface Props {
  events: WeddingEvent[]
  selectedId: string
  onSelect: (id: string) => void
}

/**
 * Horizontal timeline: six gold artworks on one glowing line, each with a
 * circular marker. Touch swipes natively; mouse drags; arrow buttons work
 * everywhere. The page itself never scrolls sideways.
 */
export default function HorizontalEventTimeline({ events, selectedId, onSelect }: Props) {
  const { t } = useTranslation()
  const scrollRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const [dragging, setDragging] = useState(false)

  // Keeps the selected event in the middle of the timeline. Only the timeline scrolls, never the page.
  useEffect(() => {
    const el = scrollRef.current
    const card = el?.querySelector<HTMLElement>(`[data-event-id="${selectedId}"]`)
    const item = card?.closest<HTMLElement>('li')
    if (!el || !item) return
    const target = item.offsetLeft + item.offsetWidth / 2 - el.clientWidth / 2
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: Math.max(0, target), behavior: reduced ? 'auto' : 'smooth' })
  }, [selectedId])

  function scrollByPage(dir: 1 | -1) {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.6, behavior: 'smooth' })
  }

  // Mouse drag only. Touch and pen keep the browser's native swipe.
  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || !scrollRef.current) return
    drag.current = { x: e.clientX, left: scrollRef.current.scrollLeft, moved: false }
  }
  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const el = scrollRef.current
    if (!drag.current || !el) return
    const dx = e.clientX - drag.current.x
    if (Math.abs(dx) > 4 && !drag.current.moved) {
      drag.current.moved = true
      setDragging(true)
    }
    if (drag.current.moved) el.scrollLeft = drag.current.left - dx
  }
  function endDrag() {
    drag.current = null
    setDragging(false)
  }

  return (
    <div className="relative w-full">
      <div
        ref={scrollRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        className={`timeline-scroll snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-2 ${dragging ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
        style={{ scrollbarWidth: 'none' }}
      >
        <ol
          aria-label={t('overview.timelineLabel')}
          className="relative flex w-max items-end gap-[clamp(18px,5vw,40px)] px-[max(16px,calc(50vw-clamp(60px,15vw,90px)))]"
        >
          {/* One glowing gold line through every marker */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[9px] h-[2px] bg-gradient-to-r from-transparent via-[#e0b04a] to-transparent shadow-[0_0_12px_rgba(255,211,77,0.8)]"
          />
          {events.map((event) => {
            const active = event.id === selectedId
            return (
              <li key={event.id} className="flex w-[clamp(120px,30vw,180px)] shrink-0 snap-center flex-col items-center">
                <EventTimelineCard event={event} active={active} onSelect={onSelect} />
                <span aria-hidden="true" className={`timeline-marker mt-1 block h-[18px] w-[18px] rounded-full ${active ? 'timeline-marker-on' : ''}`} />
              </li>
            )
          })}
        </ol>
      </div>

      <div className="mt-2 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => scrollByPage(-1)}
          aria-label={t('overview.prevEvent')}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 text-cream focus-visible:outline-2 focus-visible:outline-gold"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => scrollByPage(1)}
          aria-label={t('overview.nextEvent')}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/60 bg-black/40 text-cream focus-visible:outline-2 focus-visible:outline-gold"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
