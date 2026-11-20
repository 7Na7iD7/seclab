import { useEffect, useState } from 'react'
import { Icon } from '@/ui/icons'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

export function useOnline(): boolean {
  const [on, setOn] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return on
}

export function InstallButton() {
  const [ev, setEv] = useState<InstallEvent | null>(null)
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault()
      setEv(e as InstallEvent)
    }
    const done = () => setEv(null)
    window.addEventListener('beforeinstallprompt', on)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', on)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  if (!ev) return null
  return (
    <button
      type="button"
      className="search-btn install-btn"
      onClick={() => {
        void ev.prompt()
        void ev.userChoice.finally(() => setEv(null))
      }}
    >
      <Icon name="download" size={16} /> <span>نصب برنامه</span>
    </button>
  )
}

export function PwaToasts() {
  const online = useOnline()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const on = () => {
      setReady(true)
      window.setTimeout(() => setReady(false), 6000)
    }
    window.addEventListener('seclab-offline-ready', on)
    return () => window.removeEventListener('seclab-offline-ready', on)
  }, [])
  if (!online)
    return (
      <div className="pwa-toast off" role="status">
        <Icon name="wifiOff" size={16} /> آفلاین هستید؛ همهٔ اسلایدها و آزمایشگاه‌ها همچنان کار می‌کنند.
      </div>
    )
  if (ready)
    return (
      <div className="pwa-toast ok" role="status">
        <Icon name="check" size={16} /> آماده برای استفادهٔ آفلاین
      </div>
    )
  return null
}
