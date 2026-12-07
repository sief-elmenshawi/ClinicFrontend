import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }

    const id = hash.slice(1)
    let attempts = 0
    let timerId: number | undefined

    const scrollToTarget = () => {
      const target = document.getElementById(id)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
        return
      }
      if (attempts < 10) {
        attempts += 1
        timerId = window.setTimeout(scrollToTarget, 50)
      }
    }

    scrollToTarget()
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [pathname, hash])

  return null
}
