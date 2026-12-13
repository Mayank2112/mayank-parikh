import { describe, expect, it } from 'vitest'
import { isInvitePath } from './router'

describe('isInvitePath at the site root', () => {
  it('accepts the invite path, with or without a trailing slash', () => {
    expect(isInvitePath('/wedding/invite', '/')).toBe(true)
    expect(isInvitePath('/wedding/invite/', '/')).toBe(true)
  })

  it('rejects every other path, so they show a 404 instead of redirecting', () => {
    expect(isInvitePath('/', '/')).toBe(false)
    expect(isInvitePath('/invite', '/')).toBe(false)
    expect(isInvitePath('/wedding', '/')).toBe(false)
    expect(isInvitePath('/wedding/invite/extra', '/')).toBe(false)
  })
})

describe('isInvitePath under a project-site base (GitHub Pages)', () => {
  it('accepts the invite path under the base', () => {
    expect(isInvitePath('/mayank-parikh/wedding/invite', '/mayank-parikh/')).toBe(true)
    expect(isInvitePath('/mayank-parikh/wedding/invite/', '/mayank-parikh/')).toBe(true)
  })

  it('rejects the invite path without the base, and other paths', () => {
    expect(isInvitePath('/wedding/invite', '/mayank-parikh/')).toBe(false)
    expect(isInvitePath('/mayank-parikh/', '/mayank-parikh/')).toBe(false)
    expect(isInvitePath('/mayank-parikh/invite', '/mayank-parikh/')).toBe(false)
  })
})
