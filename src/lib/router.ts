import { useEffect, useRef, useSyncExternalStore } from 'react'

// Small hash router. Hash URLs work on any static host, and Android's back
// gesture walks the history. Open sheets sit on top of the page as an extra
// history entry, so back closes the sheet first.

interface Overlay { close: () => void }
interface Snapshot { path: string; key: string }

const overlays: Overlay[] = []
const scrolls = new Map<string, number>()
const listeners = new Set<() => void>()
let ignorePops = 0
let pendingBack = 0

const newKey = () => Math.random().toString(36).slice(2)
const readPath = () => location.hash.replace(/^#/, '') || '/'

history.scrollRestoration = 'manual'
if (!history.state?.key) history.replaceState({ key: newKey(), depth: 0 }, '')
let snap: Snapshot = { path: readPath(), key: history.state.key }

function sync() {
  if (!history.state?.key) history.replaceState({ key: newKey(), depth: 1 }, '') // typed URL
  const key = history.state.key as string
  const path = readPath()
  if (key === snap.key && path === snap.path) return
  scrolls.set(snap.key, window.scrollY)
  snap = { path, key }
  listeners.forEach((l) => l())
}

window.addEventListener('popstate', () => {
  if (ignorePops > 0) {
    ignorePops--
    return
  }
  overlays.pop()?.close()
  sync()
})
window.addEventListener('hashchange', sync)

export function navigate(path: string, { replace = false } = {}) {
  // Leaving through a link inside a sheet: the page takes over the sheet's history entry.
  const fromSheet = overlays.length > 0
  while (overlays.length) overlays.pop()!.close()
  const depth = (history.state?.depth ?? 0) + (replace || fromSheet ? 0 : 1)
  history[replace || fromSheet ? 'replaceState' : 'pushState']({ key: newKey(), depth: fromSheet ? depth + 1 : depth }, '', `#${path}`)
  sync()
}

/** Up/back button. Falls back to a page when there is no history to go back to. */
export function back(fallback = '/') {
  if ((history.state?.depth ?? 0) > 0) history.back()
  else navigate(fallback, { replace: true })
}

export function useRoute(): Snapshot {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => snap)
}

export const savedScroll = (key: string) => scrolls.get(key) ?? 0

/** While `open`, a back press calls `onClose` (topmost overlay only). */
export function useBackClose(open: boolean, onClose: () => void) {
  const ref = useRef(onClose)
  ref.current = onClose
  useEffect(() => {
    if (!open) return
    const entry: Overlay = { close: () => ref.current() }
    overlays.push(entry)
    history.pushState({ ...history.state, overlay: true }, '')
    return () => {
      const i = overlays.indexOf(entry)
      if (i < 0) return // already closed by back or by navigate()
      overlays.splice(i, 1)
      // Several sheets can close in one tick. One history.go keeps Chrome from merging the calls.
      if (++pendingBack > 1) return
      setTimeout(() => {
        const n = pendingBack
        pendingBack = 0
        ignorePops++
        history.go(-n)
      }, 0)
    }
  }, [open])
}
