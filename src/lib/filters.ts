import type { Dish } from './types'

export const FACETS = ['time', 'status', 'cuisine', 'proteins', 'carbs'] as const
export type Facet = (typeof FACETS)[number]
export type Filters = Partial<Record<Facet, string[]>>

export const FACET_LABELS: Record<Facet, string> = { time: 'Time', status: 'Status', cuisine: 'Cuisine', proteins: 'Protein', carbs: 'Carb' }

export const VALUE_LABELS: Record<string, string> = {
  quick: 'Under 30 min', medium: '30 to 60 min', long: 'Over 60 min',
  'want-to-try': 'Want to try', cooked: 'Cooked', mastered: 'Mastered',
}
export const label = (v: string) => VALUE_LABELS[v] ?? v.charAt(0).toUpperCase() + v.slice(1).replaceAll('-', ' ')

/** Known values in display order. Values found only in the data come after them. */
export const VALUES: Record<Facet, string[]> = {
  time: ['quick', 'medium', 'long'],
  status: ['want-to-try', 'cooked', 'mastered'],
  cuisine: ['egyptian', 'arabic', 'italian', 'german', 'european', 'american', 'mexican', 'asian', 'indian', 'basic', 'other'],
  proteins: ['chicken', 'beef', 'lamb', 'fish', 'seafood', 'eggs', 'veggie'],
  carbs: ['rice', 'pasta', 'potato', 'bread', 'other'],
}

const valuesOf = (d: Dish, f: Facet): string[] => {
  const v = d[f]
  return Array.isArray(v) ? v : [v]
}

/** Several values in one filter widen the result, several filters narrow it. */
export function matches(d: Dish, filters: Filters): boolean {
  return FACETS.every((f) => !filters[f]?.length || valuesOf(d, f).some((v) => filters[f]!.includes(v)))
}

/**
 * The filter values that can change this list. A value that fits no dish or
 * every dish is left out, and so is a filter with no values left. Values that
 * are switched on always stay, so they can be switched off.
 */
export function availableFilters(dishes: Dish[], active: Filters = {}): { facet: Facet; values: string[] }[] {
  return FACETS.map((facet) => {
    const counts = new Map<string, number>()
    for (const d of dishes) for (const v of valuesOf(d, facet)) counts.set(v, (counts.get(v) ?? 0) + 1)
    const order = [...new Set([...VALUES[facet], ...counts.keys()])]
    const values = order.filter((v) => {
      const n = counts.get(v) ?? 0
      return active[facet]?.includes(v) || (n > 0 && n < dishes.length)
    })
    return { facet, values }
  }).filter((x) => x.values.length > 0)
}

export const activeCount = (f: Filters) => FACETS.reduce((n, k) => n + (f[k]?.length ?? 0), 0)

export function toggleFilter(f: Filters, facet: Facet, value: string): Filters {
  const cur = f[facet] ?? []
  return { ...f, [facet]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] }
}

/** Random pick. A dish that was never cooked is four times as likely as one that was. */
export function surprise(dishes: Dish[], not?: string, random = Math.random): Dish | null {
  const pool = dishes.length > 1 ? dishes.filter((d) => d.id !== not) : dishes
  const weight = (d: Dish) => (d.status === 'want-to-try' ? 4 : 1)
  let r = random() * pool.reduce((n, d) => n + weight(d), 0)
  for (const d of pool) if ((r -= weight(d)) < 0) return d
  return pool[pool.length - 1] ?? null
}
