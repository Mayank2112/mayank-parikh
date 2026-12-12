import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { splitDuration, useCountdown } from './useCountdown'

describe('splitDuration', () => {
  it('splits milliseconds into days, hours, minutes and seconds', () => {
    const ms = ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000
    expect(splitDuration(ms)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false })
  })

  it('returns done when the target has passed', () => {
    expect(splitDuration(-1)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, done: true })
  })
})

describe('useCountdown', () => {
  const target = '2027-02-02T11:45:00+05:30'
  const targetMs = new Date(target).getTime()

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns the remaining time at mount and updates every second', () => {
    let clock = targetMs - 90_000 // 1 min 30 s before target
    const now = () => clock
    const { result } = renderHook(() => useCountdown(target, now))

    expect(result.current).toMatchObject({ days: 0, hours: 0, minutes: 1, seconds: 30, done: false })

    act(() => {
      clock += 31_000
      vi.advanceTimersByTime(1000)
    })
    expect(result.current).toMatchObject({ minutes: 0, seconds: 59, done: false })
  })

  it('reports done once the clock reaches the target', () => {
    const now = () => targetMs + 1
    const { result } = renderHook(() => useCountdown(target, now))
    expect(result.current.done).toBe(true)
  })
})
