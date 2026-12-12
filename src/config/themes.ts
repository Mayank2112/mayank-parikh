/** Visual identity for each scene. Colour pairs are chosen for WCAG AA contrast on their text. */

export type ThemeId =
  | 'royal'
  | 'divine'
  | 'turmeric'
  | 'mehendi'
  | 'sangeet'
  | 'wedding'
  | 'reception'

export interface Theme {
  background: string
  text: string
  muted: string
  accent: string
  /** RGB triplet for particles, e.g. "255,217,122". */
  particle: string
  /** Text colour on the CTA button, chosen for contrast against `accent`. */
  ctaText: string
}

export const themes: Record<ThemeId, Theme> = {
  royal: {
    background: 'radial-gradient(ellipse at 50% 30%, #8a1e2e 0%, #4a0c17 55%, #230409 100%)',
    text: '#fff3d6',
    muted: '#f5d98a',
    accent: '#e0b04a',
    particle: '255,217,122',
    ctaText: '#2b1a05',
  },
  divine: {
    background: 'radial-gradient(ellipse at 50% 40%, #7a2a14 0%, #3b0f12 60%, #1d0608 100%)',
    text: '#fff3d6',
    muted: '#ffd27a',
    accent: '#f2b233',
    particle: '255,200,90',
    ctaText: '#2b1a05',
  },
  turmeric: {
    background: 'radial-gradient(ellipse at 50% 35%, #ffe27a 0%, #f7b500 55%, #d98a00 100%)',
    text: '#4a0c17',
    muted: '#5b2a06',
    accent: '#7a1f2b',
    particle: '255,250,200',
    ctaText: '#fff8e1',
  },
  mehendi: {
    background: 'radial-gradient(ellipse at 50% 35%, #4d6b2e 0%, #2a3d19 60%, #14200c 100%)',
    text: '#f8f1d8',
    muted: '#e7d28a',
    accent: '#d9a441',
    particle: '230,243,168',
    ctaText: '#2b1a05',
  },
  sangeet: {
    background: 'radial-gradient(ellipse at 50% 35%, #5b2a7a 0%, #2c1440 60%, #150a22 100%)',
    text: '#fff3f7',
    muted: '#ffc6e0',
    accent: '#f2b233',
    particle: '255,209,234',
    ctaText: '#2b1a05',
  },
  wedding: {
    background: 'radial-gradient(ellipse at 50% 30%, #fff8ea 0%, #f3e2c0 60%, #e6c98e 100%)',
    text: '#4a0c17',
    muted: '#7a1f2b',
    accent: '#8a5a14',
    particle: '201,150,58',
    ctaText: '#fff8e1',
  },
  reception: {
    background: 'radial-gradient(ellipse at 50% 30%, #2a2140 0%, #14101f 65%, #08060d 100%)',
    text: '#fff3d6',
    muted: '#f2d27a',
    accent: '#f2b233',
    particle: '255,224,138',
    ctaText: '#2b1a05',
  },
}
