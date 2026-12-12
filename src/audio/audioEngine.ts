import { gsap } from 'gsap'
import { tracks, type TrackId } from '../config/audio'
import { publicUrl } from '../config/assets'

/**
 * Single audio engine for the whole experience.
 * - Nothing plays until setEnabled(true), which the UI calls only after a user gesture.
 * - Track changes crossfade. Failed loads are logged and skipped, never thrown.
 */
class AudioEngine {
  private elements = new Map<TrackId, HTMLAudioElement>()
  private current: TrackId | null = null
  private enabled = false
  private volume = 0.6

  private element(id: TrackId): HTMLAudioElement {
    let el = this.elements.get(id)
    if (!el) {
      el = new Audio(publicUrl(tracks[id].src))
      el.loop = true
      el.preload = 'none'
      el.volume = 0
      this.elements.set(id, el)
    }
    return el
  }

  /** Turn music on or off. Only call from a user gesture (tap or click). */
  setEnabled(on: boolean): void {
    this.enabled = on
    if (on) {
      if (this.current) void this.play(this.current)
    } else if (this.current) {
      this.fadeOut(this.current)
    }
  }

  /** Crossfade to a track. No-op while disabled or if it is already playing. */
  async play(id: TrackId): Promise<void> {
    if (!this.enabled) return
    const el = this.element(id)
    if (this.current === id && !el.paused) return

    if (this.current && this.current !== id) this.fadeOut(this.current)
    this.current = id

    gsap.killTweensOf(el)
    try {
      await el.play()
    } catch (err) {
      // Autoplay refused or file missing: stay silent rather than break the experience.
      if (import.meta.env.DEV) console.warn(`[audio] could not play "${id}"`, err)
      return
    }
    gsap.to(el, { volume: this.volume, duration: 1.2, ease: 'power1.out' })
  }

  setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value))
    if (this.current) {
      const el = this.element(this.current)
      gsap.killTweensOf(el)
      el.volume = this.volume
    }
  }

  getVolume(): number {
    return this.volume
  }

  /** Short one-shot effect such as temple bells. Only call from a user gesture. */
  playSfx(src: string, volume = 0.5): void {
    const sfx = new Audio(publicUrl(src))
    sfx.volume = volume
    sfx.play().catch((err: unknown) => {
      if (import.meta.env.DEV) console.warn('[audio] sfx failed', err)
    })
  }

  private fadeOut(id: TrackId): void {
    const el = this.elements.get(id)
    if (!el) return
    gsap.killTweensOf(el)
    gsap.to(el, { volume: 0, duration: 0.9, ease: 'power1.in', onComplete: () => el.pause() })
  }
}

export const audio = new AudioEngine()
