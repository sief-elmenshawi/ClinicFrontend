import { WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLanguage } from '../../hooks/useLanguage'

export function OfflineBanner() {
  const { tr } = useLanguage()
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)

    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  if (online) return null

  return (
    <div
      role="alert"
      className="sticky top-0 z-[110] flex items-center justify-center gap-2 bg-danger-600 px-4 py-2 text-xs font-black text-white shadow-md"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>
        {tr(
          'أنت غير متصل بالإنترنت حاليًا — تحقق من اتصالك للمتابعة.',
          'You are currently offline — check your connection to continue.',
        )}
      </span>
    </div>
  )
}
