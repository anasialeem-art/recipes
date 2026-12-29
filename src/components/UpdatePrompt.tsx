import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** Registers the service worker. A new version waits until Reload is tapped. */
export function UpdatePrompt() {
  const { offlineReady: [ready, setReady], needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()
  useEffect(() => {
    if (!ready) return
    const t = setTimeout(() => setReady(false), 4000)
    return () => clearTimeout(t)
  }, [ready, setReady])
  if (!ready && !needRefresh) return null
  return (
    <div role="status" className="toast elevated fixed inset-x-4 top-[calc(env(safe-area-inset-top)+8px)] z-[60] mx-auto flex min-h-13 max-w-md items-center gap-3 rounded-[16px] bg-surface pr-1.5 pl-4">
      <p className="flex-1 font-medium">{needRefresh ? 'A new version is ready.' : 'Ready to work offline.'}</p>
      {needRefresh && <button type="button" onClick={() => updateServiceWorker(true)} className="btn min-h-11 bg-accent-fill px-4 text-on-accent">Reload</button>}
    </div>
  )
}
