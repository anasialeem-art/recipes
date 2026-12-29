import type { Dish, Ingredient } from './types'

// Amounts are always calculated from the recipe as written, so rounding never
// adds up. At the original servings, amounts stay exactly as written, except
// that small liquids are shown in spoons. Never cups.

export interface UnitInfo { value: string | null; one: string; many: string }

/** Units offered in the editor. `null` means pieces, such as "4 eggs". */
export const UNITS: UnitInfo[] = [
  { value: 'g', one: 'g', many: 'g' },
  { value: 'ml', one: 'ml', many: 'ml' },
  { value: null, one: 'piece', many: 'pieces' },
  { value: 'tsp', one: 'tsp', many: 'tsp' },
  { value: 'tbsp', one: 'tbsp', many: 'tbsp' },
  { value: 'pinch', one: 'pinch', many: 'pinches' },
  { value: 'clove', one: 'clove', many: 'cloves' },
  { value: 'slice', one: 'slice', many: 'slices' },
  { value: 'bunch', one: 'bunch', many: 'bunches' },
  { value: 'can', one: 'can', many: 'cans' },
  { value: 'pack', one: 'pack', many: 'packs' },
]
const UNIT_MAP = new Map(UNITS.map((u) => [u.value, u]))

const ML_PER_TSP = 5
const TSP_PER_TBSP = 3
const SPOON_BELOW_ML = 30

const clean = (n: number) => Math.round(n * 1e6) / 1e6
const toStep = (n: number, step: number) => clean(Math.round(clean(n / step)) * step)
/** Rounds to a step, but never down to nothing. */
const atLeast = (n: number, step: number) => Math.max(step, toStep(n, step))

function roundMetric(n: number): number {
  if (n < 1) return atLeast(n, 0.1)
  if (n < 10) return toStep(n, 0.5)
  if (n < 50) return toStep(n, 1)
  if (n <= 250) return toStep(n, 5)
  return toStep(n, 10)
}

const roundCount = (n: number) => (n < 4 ? atLeast(n, 0.5) : Math.round(n))

const FRACTIONS: Record<string, string> = { '0.125': '⅛', '0.25': '¼', '0.5': '½', '0.75': '¾' }

/** 1.5 becomes "1½". Values without a common fraction stay decimal. */
export function formatFraction(n: number): string {
  const whole = Math.floor(n)
  const rest = clean(n - whole)
  if (rest === 0) return String(whole)
  const f = FRACTIONS[String(rest)]
  return f ? `${whole || ''}${f}` : String(Math.round(n * 100) / 100)
}

function spoons(tsp: number): string {
  if (tsp < 0.1875) return '⅛ tsp'
  const small = tsp < 1 ? toStep(tsp, 0.25) : toStep(tsp, 0.5)
  if (small < TSP_PER_TBSP) return `${formatFraction(small)} tsp`
  return `${formatFraction(toStep(tsp / TSP_PER_TBSP, 0.5))} tbsp`
}

/** The amount with its unit, such as "100 g", "1½ tbsp" or "4". Empty when there is no amount. */
export function formatAmount(amount: number | null, unit: string | null, factor = 1): string {
  if (amount === null || !Number.isFinite(amount) || amount <= 0) return ''
  const n = clean(amount * factor)
  const asWritten = Math.abs(factor - 1) < 1e-9

  if (unit === 'ml' && n < SPOON_BELOW_ML) return spoons(n / ML_PER_TSP)
  if (unit === 'g' || unit === 'ml') return `${asWritten ? n : roundMetric(n)} ${unit}`
  if (unit === 'tsp' || unit === 'tbsp') {
    if (asWritten) return `${formatFraction(n)} ${unit}`
    return spoons(unit === 'tsp' ? n : n * TSP_PER_TBSP)
  }
  const count = asWritten ? n : unit === 'pinch' ? Math.max(1, Math.round(n)) : roundCount(n)
  if (unit === null) return formatFraction(count)
  const info = UNIT_MAP.get(unit)
  return `${formatFraction(count)} ${info ? (count > 1 ? info.many : info.one) : unit}`
}

export function formatIngredient(ing: Ingredient, factor = 1): string {
  return [formatAmount(ing.amount, ing.unit, factor), ing.name].filter(Boolean).join(' ')
}

/** Scale factor for showing `dish` at `servings`. */
export const factorFor = (dish: Pick<Dish, 'baseServings'>, servings: number) => servings / dish.baseServings

export const MULTIPLIERS = [0.5, 1, 1.5, 2]
export const formatServings = (n: number) => String(Math.round(n * 10) / 10)

// ---- Steps ----

const TOKEN = /\{(i\d+)\}/g

export type StepPart = { text: string } | { ingredient: Ingredient } | { missing: string }

/** Splits "Melt {i1}." into text and ingredients. */
export function parseStep(text: string, ingredients: Ingredient[]): StepPart[] {
  const byId = new Map(ingredients.map((i) => [i.id, i]))
  const parts: StepPart[] = []
  let last = 0
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) })
    const ingredient = byId.get(m[1])
    parts.push(ingredient ? { ingredient } : { missing: m[1] })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

export function stepToText(text: string, ingredients: Ingredient[], factor = 1): string {
  return parseStep(text, ingredients)
    .map((p) => ('text' in p ? p.text : 'ingredient' in p ? formatIngredient(p.ingredient, factor) : '(removed ingredient)'))
    .join('')
}

/** Ids of the ingredients a step mentions. */
export const stepIngredientIds = (text: string) => [...text.matchAll(TOKEN)].map((m) => m[1])

/** When an ingredient is deleted, steps keep its name as plain text. */
export const detachIngredient = (text: string, ing: Ingredient) => text.replaceAll(`{${ing.id}}`, ing.name)
