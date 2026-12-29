import { ArrowLeft } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { back, navigate } from '../lib/router'

const ARABIC = /[\u0600-\u06ff]/

/** User text (names, ingredients, notes). Isolated, so Arabic never flips what is around it. */
export function Bdi({ children }: { children: string }) {
  return <bdi lang={ARABIC.test(children) ? 'ar' : undefined}>{children}</bdi>
}

export function TopBar({ title, backTo, children }: { title?: ReactNode; backTo?: string; children?: ReactNode }) {
  return (
    <header className="pt-safe sticky top-0 z-30 bg-bg/95 backdrop-blur">
      <div className="flex min-h-14 items-center gap-1 px-2">
        {backTo && <IconButton label="Back" onClick={() => back(backTo)}><ArrowLeft /></IconButton>}
        <h1 className={`min-w-0 flex-1 truncate text-left text-xl font-bold ${backTo ? '' : 'pl-2'}`}>{title}</h1>
        {children}
      </div>
    </header>
  )
}

export function IconButton({ label, className = '', ...p }: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={label} title={label} className={`press grid size-12 shrink-0 place-items-center rounded-full ${className}`} {...p} />
}

type Kind = 'primary' | 'soft' | 'plain' | 'danger'
const KINDS: Record<Kind, string> = {
  primary: 'bg-accent text-on-accent',
  soft: 'bg-accent-soft text-accent',
  plain: 'bg-surface-2 text-text',
  danger: 'bg-danger-soft text-danger',
}
export function Button({ kind = 'primary', className = '', ...p }: { kind?: Kind } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`btn press disabled:opacity-40 ${KINDS[kind]} ${className}`} {...p} />
}

export function Chip({ on, children, className = '', ...p }: { on: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-pressed={on}
      className={`press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2 text-text'} ${className}`} {...p}>
      {children}
    </button>
  )
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-16 text-center text-muted">
      <div className="mb-4 grid size-20 place-items-center rounded-full bg-surface-2">{icon}</div>
      <p className="text-lg font-semibold text-text">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  )
}

export function NotFound() {
  return (
    <>
      <TopBar title="Not found" backTo="/" />
      <Empty icon={null} title="This page does not exist anymore">
        <Button className="mt-4" onClick={() => navigate('/', { replace: true })}>Go to Home</Button>
      </Empty>
    </>
  )
}
