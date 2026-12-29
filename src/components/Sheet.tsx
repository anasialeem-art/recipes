import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useBackClose } from '../lib/router'
import { Button, IconButton } from './ui'

/** Bottom sheet. Closes on a tap outside, the X button and Android back. */
export function Sheet({ open, onClose, title, children, footer }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode
}) {
  useBackClose(open, onClose)
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true">
      <div className="anim-fade absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="anim-rise relative mx-auto flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl bg-surface">
        <div className="flex items-center gap-2 pt-2 pr-2 pl-5">
          <h2 className="min-w-0 flex-1 truncate text-left text-lg font-bold">{title}</h2>
          <IconButton label="Close" onClick={onClose}><X /></IconButton>
        </div>
        <div className={`overflow-y-auto overscroll-contain px-5 pt-1 ${footer ? 'pb-4' : 'pb-[calc(24px+env(safe-area-inset-bottom))]'}`}>{children}</div>
        {footer && <div className="flex gap-3 border-t border-line px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Confirm({ open, onClose, title, children, action, onConfirm, danger }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; action: string; onConfirm: () => void; danger?: boolean
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} footer={
      <>
        <Button kind="plain" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button kind={danger ? 'danger' : 'primary'} className="flex-1" onClick={() => { onClose(); onConfirm() }}>{action}</Button>
      </>
    }>
      <div className="text-muted">{children}</div>
    </Sheet>
  )
}
