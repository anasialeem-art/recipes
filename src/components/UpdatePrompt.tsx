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
    <div role="status" className="anim-fade fixed inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-text px-4 py-3 text-bg shadow-xl">
      <p className="flex-1 font-semibold">{needRefresh ? 'A new version is ready.' : 'Ready to work offline.'}</p>
      {needRefresh && (
        <button onClick={() => updateServiceWorker(true)} className="press min-h-11 rounded-xl bg-accent px-4 font-semibold text-on-accent">Reload</button>
      )}
    </div>
  )
}
