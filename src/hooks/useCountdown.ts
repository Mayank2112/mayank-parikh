import { useEffect, useState } from 'react'

export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  /** True once the target time has passed. */
  done: boolean
}

/** Split a millisecond difference into days/hours/minutes/seconds. */
export function splitDuration(ms: number): CountdownParts {
  if (ms <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true }
  const total = Math.floor(ms / 1000)
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: false,
  }
}

/**
 * Live countdown to a target instant.
 * @param target Date or ISO string with offset, e.g. "2027-02-02T11:45:00+05:30".
 * @param now Optional clock override (tests). Defaults to Date.now().
 */
export function useCountdown(target: Date | string, now: () => number = Date.now): CountdownParts {
  const targetMs = new Date(target).getTime()
  const [parts, setParts] = useState<CountdownParts>(() => splitDuration(targetMs - now()))

  useEffect(() => {
    const tick = () => setParts(splitDuration(targetMs - now()))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
    // `now` is intentionally excluded: callers pass a stable function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetMs])

  return parts
}
