import { format } from 'date-fns'
import { useCallback, useEffect, useState } from 'react'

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

export function useSyncedDate(today: Date): [string, (value: string) => void] {
  const todayStr = format(today, 'yyyy-MM-dd')
  const [state, setState] = useState(() => ({
    selected: todayStr,
    pinnedToday: todayStr,
  }))

  const selectedDate =
    state.selected === state.pinnedToday && state.pinnedToday !== todayStr
      ? todayStr
      : state.selected

  const setSelectedDate = useCallback(
    (value: string) => {
      setState({ selected: value, pinnedToday: todayStr })
    },
    [todayStr],
  )

  return [selectedDate, setSelectedDate]
}
