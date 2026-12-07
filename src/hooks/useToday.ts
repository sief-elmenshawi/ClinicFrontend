import { useEffect, useState } from 'react'

function msUntilNextMidnight(from: Date): number {
  const next = new Date(from)
  next.setHours(24, 0, 1, 0)
  return Math.max(1000, next.getTime() - from.getTime())
}

export function useToday(): Date {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    let timerId: number | undefined

    const scheduleNext = (base: Date) => {
      timerId = window.setTimeout(() => {
        const now = new Date()
        setToday(now)
        scheduleNext(now)
      }, msUntilNextMidnight(base))
    }

    scheduleNext(today)
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [today])

  return today
}
