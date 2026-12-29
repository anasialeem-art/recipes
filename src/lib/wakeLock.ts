import { useEffect, useState } from 'react'

/** Keeps the screen on while mounted. Android drops the lock when the app is hidden, so it is taken again on return. */
export function useWakeLock(): boolean {
  const [on, setOn] = useState(true)
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let gone = false
    const request = async () => {
      if (gone || document.visibilityState !== 'visible') return
      try {
        const l = await navigator.wakeLock.request('screen')
        if (gone) return void l.release()
        lock = l
        setOn(true)
      } catch {
        setOn(false) // not supported, or battery saver refused it
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
  return on
}
