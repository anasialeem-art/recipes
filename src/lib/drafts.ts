import { useCallback, useEffect, useRef } from 'react'
import { db } from './db'

/**
 * Autosaves form content. Writes shortly after the last change, and at once
 * when the app goes to the background or the page closes. `null` means there
 * is nothing worth keeping. Call the returned function once the form is saved.
 */
export function useDraft(key: string, data: unknown | null): { flush: () => void; finish: () => Promise<void> } {
  const latest = useRef(data)
  const pending = useRef(false)
  const done = useRef(false)
  const first = useRef(true)
  latest.current = data

  const flush = useCallback(() => {
    if (done.current || !pending.current) return
    pending.current = false
    const d = latest.current
    void (d === null ? db.drafts.delete(key) : db.drafts.put({ key, data: d, updatedAt: Date.now() }))
  }, [key])

  useEffect(() => {
    if (first.current) { first.current = false; return }
    pending.current = true
    const t = setTimeout(flush, 300)
    return () => clearTimeout(t)
  }, [data, flush])

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  const finish = useCallback(async () => {
    done.current = true
    await db.drafts.delete(key)
  }, [key])
  return { flush, finish }
}
