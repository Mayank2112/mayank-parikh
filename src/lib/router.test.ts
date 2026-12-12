import { describe, expect, it } from 'vitest'
import { isInvitePath } from './router'

describe('isInvitePath', () => {
  it('accepts the invite path, with or without a trailing slash', () => {
    expect(isInvitePath('/wedding/invite')).toBe(true)
    expect(isInvitePath('/wedding/invite/')).toBe(true)
  })

  it('rejects every other path, so they show a 404 instead of redirecting', () => {
    expect(isInvitePath('/')).toBe(false)
    expect(isInvitePath('/invite')).toBe(false)
    expect(isInvitePath('/wedding')).toBe(false)
    expect(isInvitePath('/wedding/invite/extra')).toBe(false)
  })
})
