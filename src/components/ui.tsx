import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { back, navigate } from '../lib/router'

const ARABIC = /[\u0600-\u06ff]/

/** User text (names, ingredients, notes). Isolated, so Arabic never flips what is around it. */
export function Bdi({ children }: { children: string }) {
  return <bdi lang={ARABIC.test(children) ? 'ar' : undefined}>{children}</bdi>
}

/** Bar at the top. With `large` the title starts big below the bar and moves into it on scrolling. */
export function TopBar({ title, backTo, large, children }: { title: ReactNode; backTo?: string; large?: boolean; children?: ReactNode }) {
  const inBar = 'bar-title pointer-events-none absolute inset-x-26 truncate text-center font-semibold'
  return (
    <>
      <header className={`bar pt-safe sticky top-0 z-30 ${large ? 'bar-large' : ''}`}>
        <div className="relative flex min-h-12 items-center px-1">
          {backTo && <IconButton label="Back" onClick={() => back(backTo)}><ChevronLeft size={28} strokeWidth={2.2} /></IconButton>}
          {large ? <span aria-hidden className={inBar}>{title}</span> : <h1 className={inBar}>{title}</h1>}
          <span className="flex-1" />
          {children}
        </div>
      </header>
      {large && <h1 className="px-4 pb-2.5 text-left text-large font-bold break-words">{title}</h1>}
    </>
  )
}

export function IconButton({ label, className = '', ...p }: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={label} title={label} className={`tap-text grid size-12 shrink-0 place-items-center text-accent ${className}`} {...p} />
}

/** Text button for bars and rows. */
export function TextButton({ className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`tap-text min-h-12 shrink-0 px-3 text-accent ${className}`} {...p} />
}

type Kind = 'primary' | 'soft' | 'danger'
const KINDS: Record<Kind, string> = {
  primary: 'bg-accent-fill text-on-accent',
  soft: 'bg-soft text-accent',
  danger: 'bg-fill text-danger',
}
export function Button({ kind = 'primary', className = '', ...p }: { kind?: Kind } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`btn disabled:opacity-40 ${KINDS[kind]} ${className}`} {...p} />
}

export function Chip({ on, className = '', ...p }: { on?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-pressed={on} className={`chip ${className}`} {...p} />
}

/** One choice out of a few. */
export function Segmented<T extends string | number>({ label, options, value, onChange }: {
  label: string; options: { value: T; text: string }[]; value: T | null; onChange: (v: T) => void
}) {
  const at = options.findIndex((o) => o.value === value)
  return (
    <div role="group" aria-label={label} className="segmented">
      {at >= 0 && <span aria-hidden className="segmented-thumb" style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${at * 100}%)` }} />}
      {options.map((o) => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.text}</button>)}
    </div>
  )
}

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" onClick={() => onChange(!on)} />
}

/** Rows that belong together, with an optional title above and a remark below. */
export function Group({ title, note, id, children }: { title?: ReactNode; note?: ReactNode; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-16">
      {title && <h2 className="px-1 pb-2 text-section font-bold">{title}</h2>}
      <div className="card rows">{children}</div>
      {note && <p className="px-4 pt-2 text-note text-muted">{note}</p>}
    </section>
  )
}

/** A row that opens something. */
export function LinkRow({ value, children, ...p }: { value?: ReactNode } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'>) {
  return (
    <button type="button" className="row" {...p}>
      <span className="min-w-0 flex-1">{children}</span>
      {value !== undefined && <span className="shrink-0 text-muted tabular-nums">{value}</span>}
      <ChevronRight aria-hidden size={18} strokeWidth={2.4} className="-mr-1 shrink-0 text-faint" />
    </button>
  )
}

/** A row that does something. */
export function ActionRow({ danger, ...p }: { danger?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`row disabled:opacity-40 ${danger ? 'text-danger' : 'text-accent'}`} {...p} />
}

/** A labeled control as a row. With `stack` the label sits above it, for long labels and long text. */
export function Field({ text, stack, children }: { text: string; stack?: boolean; children: ReactNode }) {
  if (stack) return <label className="block px-4 pt-2.5 pb-2"><span className="block text-note text-muted">{text}</span>{children}</label>
  return <label className="row"><span className="min-w-24 flex-1 text-pretty">{text}</span>{children}</label>
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-24 text-center text-muted">
      <p className="text-title font-semibold text-text">{title}</p>
      <div className="mt-1.5 max-w-72 text-sub text-pretty">{children}</div>
    </div>
  )
}

export function NotFound() {
  return (
    <>
      <TopBar title="Not found" backTo="/" />
      <Empty title="This page does not exist anymore">
        <Button className="mt-5" onClick={() => navigate('/', { replace: true })}>Go to Home</Button>
      </Empty>
    </>
  )
}
