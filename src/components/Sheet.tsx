import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useBackClose } from '../lib/router'

const EXIT_MS = 240
let openCount = 0

/**
 * A layer above the page. It closes on a tap outside, Escape and Android back,
 * and keeps showing its last content while it leaves. The page behind it can
 * not be reached meanwhile, and gets the focus back afterwards.
 */
function Overlay({ open, onClose, className, panel, children }: { open: boolean; onClose: () => void; className: string; panel: string; children: (titleId: string) => ReactNode }) {
  const titleId = useId()
  const [mounted, setMounted] = useState(open)
  const box = useRef<HTMLDivElement>(null)
  const last = useRef<ReactNode>(null)
  if (open && !mounted) setMounted(true)
  if (open) last.current = children(titleId)

  useBackClose(open, onClose)
  useEffect(() => {
    if (open) return
    const t = setTimeout(() => setMounted(false), EXIT_MS)
    return () => clearTimeout(t)
  }, [open])
  useEffect(() => {
    if (!open) return
    const page = document.getElementById('root')!
    const before = document.activeElement as HTMLElement | null
    if (++openCount === 1) {
      page.inert = true
      document.body.style.overflow = 'hidden'
    }
    if (!box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true })
    return () => {
      if (--openCount === 0) {
        page.inert = false
        document.body.style.overflow = ''
      }
      before?.focus({ preventScroll: true })
    }
  }, [open])

  if (!mounted) return null
  return createPortal(
    <div className={`overlay fixed inset-0 z-50 flex ${className}`} data-closing={open ? undefined : ''} inert={!open}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }}>
      <div className="scrim absolute inset-0" onClick={onClose} />
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={`elevated relative outline-none ${panel}`}>{last.current}</div>
    </div>,
    document.body,
  )
}

/** Bottom sheet. */
export function Sheet({ open, onClose, title, children, footer }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode
}) {
  return (
    <Overlay open={open} onClose={onClose} className="flex-col justify-end" panel="sheet mx-auto flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-[20px] bg-bg">
      {(titleId) => (
        <>
          <div className="relative flex min-h-15 shrink-0 items-center justify-end px-1">
            <h2 id={titleId} className="pointer-events-none absolute inset-x-15 truncate text-center font-semibold">{title}</h2>
            <button type="button" aria-label="Close" onClick={onClose} className="tap-text grid size-13 place-items-center">
              <span className="grid size-8 place-items-center rounded-full bg-fill text-muted"><X size={18} strokeWidth={2.6} /></span>
            </button>
          </div>
          <div className={`min-h-0 overflow-y-auto overscroll-contain px-4 ${footer ? 'pb-4' : 'pb-[calc(24px+env(safe-area-inset-bottom))]'}`}>{children}</div>
          {footer && <div className="flex shrink-0 gap-3 px-4 pt-2 pb-[calc(16px+env(safe-area-inset-bottom))]">{footer}</div>}
        </>
      )}
    </Overlay>
  )
}

/** A question in the middle of the screen, with two answers. */
export function Confirm({ open, onClose, title, children, action, onConfirm, danger }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; action: string; onConfirm: () => void; danger?: boolean
}) {
  return (
    <Overlay open={open} onClose={onClose} className="items-center justify-center px-8" panel="alert w-full max-w-80 rounded-[20px] bg-surface p-5">
      {(titleId) => (
        <>
          <h2 id={titleId} className="font-semibold">{title}</h2>
          <div className="pt-1.5 text-sub text-muted">{children}</div>
          <div className="flex gap-2.5 pt-5">
            <button type="button" className="btn min-h-12 flex-1 bg-fill px-2" onClick={onClose}>Cancel</button>
            <button type="button" className={`btn min-h-12 flex-1 px-2 ${danger ? 'bg-danger-fill text-white' : 'bg-accent-fill text-on-accent'}`} onClick={() => { onClose(); onConfirm() }}>{action}</button>
          </div>
        </>
      )}
    </Overlay>
  )
}
