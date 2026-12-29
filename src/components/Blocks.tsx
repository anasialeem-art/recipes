import { ChevronRight, CookingPot, Drumstick, Salad, Utensils, Wheat, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Dish } from '../lib/types'

const ICONS: Record<string, LucideIcon> = { basics: Wheat, proteins: Drumstick, 'full-meals': CookingPot, extras: Salad }

export function GroupIcon({ id, size = 18 }: { id: string | undefined; size?: number }) {
  const Icon = ICONS[id ?? ''] ?? Utensils
  return <Icon aria-hidden size={size} strokeWidth={2.4} />
}

/** Colored line on top of a block. With `opens` it ends in a chevron. */
export function Head({ icon, children, opens }: { icon?: ReactNode; children: ReactNode; opens?: boolean }) {
  return <span className="head">{icon}<span className="min-w-0 flex-1">{children}</span>{opens && <ChevronRight aria-hidden size={17} strokeWidth={2.6} className="text-faint!" />}</span>
}

/** Big number with its unit, "58 dishes". */
export const Count = ({ n, unit }: { n: number | string; unit: string }) => (
  <span className="block whitespace-nowrap"><span className="text-number font-bold tabular-nums">{n}</span> <span className="font-medium text-muted">{unit}</span></span>
)

/** Mastered dishes count as cooked too. */
export function progress(dishes: Dish[]) {
  const mastered = dishes.filter((d) => d.status === 'mastered').length
  return { total: dishes.length, mastered, cooked: mastered + dishes.filter((d) => d.status === 'cooked').length }
}

/** How much of something is cooked. Even one dish stays visible. */
export function Meter({ value, total, className = '' }: { value: number; total: number; className?: string }) {
  return (
    <span aria-hidden className={`block h-2 overflow-hidden rounded-full bg-soft ${className}`}>
      {value > 0 && <span className="block h-full rounded-full bg-tint" style={{ width: `max(${(value / total) * 100}%, 8px)` }} />}
    </span>
  )
}

/** Block for a group or a title: name, number of dishes, and how many are cooked. */
export function DishesBlock({ name, group, icon, dishes, onClick, ...p }: { name: string; group?: string; icon?: ReactNode; dishes: Dish[]; onClick: () => void }) {
  const { total, cooked } = progress(dishes)
  return (
    <button type="button" data-group={group} onClick={onClick} className="card flex min-h-40 flex-col p-4 pt-3.5" {...p}>
      <Head icon={icon} opens>{name}</Head>
      <span className="flex-1" />
      <Count n={total} unit={total === 1 ? 'dish' : 'dishes'} />
      <Meter value={cooked} total={total} className="mt-2.5 w-full" />
      <span className="pt-1.5 text-note text-muted tabular-nums">{cooked} cooked</span>
    </button>
  )
}

/** A short fact, like the time a dish takes. */
export function Fact({ icon, name, children }: { icon: ReactNode; name: string; children: ReactNode }) {
  return <div className="card min-w-0 flex-[1_1_calc(50%-6px)] px-4 pt-3 pb-3.5"><Head icon={icon}>{name}</Head><p className="pt-1 font-semibold break-words">{children}</p></div>
}
