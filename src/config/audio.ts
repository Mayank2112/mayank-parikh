/**
 * Music and sound config. Files live in public/music/.
 * The shipped .wav files are silent placeholders. Replace them with licensed
 * tracks (MP3 or WAV) and update `src` here if the extension changes.
 */

export type TrackId = 'invitation' | 'ganesh' | 'haldi' | 'celebration'

export interface Track {
  /** Path relative to public/. */
  src: string
  /** Shown to guests (aria label / tooltip). */
  title: string
}

export const tracks: Record<TrackId, Track> = {
  invitation: { src: 'music/invitation-shehnai.wav', title: 'Royal shehnai' }, // [PLACEHOLDER]
  ganesh: { src: 'music/ganesh-devotional.wav', title: 'Devotional instrumental' }, // [PLACEHOLDER]
  haldi: { src: 'music/haldi-dhol.wav', title: 'Festive dhol' }, // [PLACEHOLDER]
  celebration: { src: 'music/celebration.wav', title: 'Celebration instrumental' }, // [PLACEHOLDER]
}

/** One-shot sound played when the Ganesh blessing is received. */
export const templeBellsSrc = 'music/temple-bells.wav' // [PLACEHOLDER]
