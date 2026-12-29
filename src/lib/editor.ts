import { wouldBeCircular } from './links'
import { detachIngredient } from './scaling'
import type { Dish, Ingredient } from './types'
import { uid } from './util'

// The edit form keeps ingredients as a flat list of rows in which section
// headings are rows too. That way dragging works across sections, and an
// ingredient belongs to the heading above it.

export type Row =
  | { key: string; kind: 'section'; name: string }
  | { key: string; kind: 'item'; id: string; name: string; amount: string; unit: string | null }

export interface Form {
  /** The dish as it was when editing began. Saving only writes what changed since. */
  base: Dish
  dish: Dish
  rows: Row[]
  isNew: boolean
  /** Latin search name of a new dish. Becomes its id. */
  latin: string
}

export function emptyDish(titleId: string, name = ''): Dish {
  return {
    id: '', name, titleId, cuisine: 'other', proteins: [], carbs: [], time: 'medium', status: 'want-to-try', favorite: false, baseServings: 4,
    ingredients: [], steps: [], components: [], notes: '', photo: null, source: null, cookLog: [], updatedAt: 0,
  }
}

export function toForm(dish: Dish, isNew = false): Form {
  const rows: Row[] = []
  let section: string | null = null
  for (const i of dish.ingredients) {
    if (i.section !== section) rows.push({ key: uid(), kind: 'section', name: i.section ?? '' })
    section = i.section
    rows.push({ key: i.id, kind: 'item', id: i.id, name: i.name, amount: i.amount === null ? '' : String(i.amount), unit: i.unit })
  }
  return { base: dish, dish, rows, isNew, latin: '' }
}

const VULGAR: Record<string, number> = { '⅛': 0.125, '¼': 0.25, '⅓': 1 / 3, '½': 0.5, '⅔': 2 / 3, '¾': 0.75 }

/** Reads "1.5", "1,5", "1/2", "1 1/2" and "1½". Empty is null, anything else NaN. */
export function parseAmount(text: string): number | null {
  const s = text.trim().replace(',', '.')
  if (!s) return null
  const v = s.match(/^(\d*)\s*([⅛¼⅓½⅔¾])$/)
  if (v) return Number(v[1] || 0) + VULGAR[v[2]]
  const f = s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/)
  if (f) return Number(f[3]) ? Number(f[1] ?? 0) + Number(f[2]) / Number(f[3]) : NaN
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN
}

/** Next free ingredient id. Never reuses one that a step still mentions. */
export function nextIngredientId(form: Form): string {
  const used = [...form.rows.flatMap((r) => (r.kind === 'item' ? [r.id] : [])), ...form.dish.steps.flatMap((s) => [...s.text.matchAll(/\{(i\d+)\}/g)].map((m) => m[1]))]
  return `i${Math.max(0, ...used.map((id) => Number(id.slice(1)) || 0)) + 1}`
}

export function rowsToIngredients(rows: Row[]): Ingredient[] {
  let section: string | null = null
  const out: Ingredient[] = []
  for (const r of rows) {
    if (r.kind === 'section') section = r.name.trim() || null
    else if (r.name.trim() || r.amount.trim()) out.push({ id: r.id, section, name: r.name.trim(), amount: parseAmount(r.amount), unit: r.unit })
  }
  return out
}

/** Removes an ingredient row. Steps keep its name as text. */
export function removeRow(form: Form, key: string): Form {
  const row = form.rows.find((r) => r.key === key)
  const rows = form.rows.filter((r) => r.key !== key)
  if (row?.kind !== 'item') return { ...form, rows }
  const ing = { id: row.id, name: row.name.trim() } as Ingredient
  return { ...form, rows, dish: { ...form.dish, steps: form.dish.steps.map((s) => ({ ...s, text: detachIngredient(s.text, ing) })) } }
}

/** The dish as the form describes it now. Empty rows and steps are dropped. */
export function toDish(form: Form): Dish {
  const d = form.dish
  const source = d.source && (d.source.name.trim() || d.source.url?.trim()) ? { name: d.source.name.trim(), url: d.source.url?.trim() || null } : null
  return {
    ...d,
    name: d.name.trim(),
    source,
    ingredients: rowsToIngredients(form.rows),
    steps: d.steps.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim() })),
  }
}

/** The first problem that prevents saving, or null. */
export function problem(form: Form, dishes: Map<string, Dish>): string | null {
  const d = toDish(form)
  if (!d.name) return 'Give the dish a name.'
  if (!d.titleId) return 'Choose where the dish belongs.'
  if (!(d.baseServings > 0)) return 'Servings must be a number above 0.'
  for (const i of d.ingredients) {
    if (!i.name) return 'One ingredient has an amount but no name.'
    if (i.amount !== null && !(i.amount > 0)) return `The amount for "${i.name}" is not a number above 0.`
  }
  if (d.steps.some((s) => s.timerMinutes !== null && !(s.timerMinutes > 0))) return 'A step has a timer that is not above 0 minutes.'
  if (d.components.some((c) => c.servings !== undefined && !(c.servings > 0))) return 'A linked recipe has servings that are not above 0.'
  if (!form.isNew && d.components.some((c) => wouldBeCircular(dishes, d.id, c.dishId))) return 'A linked recipe already uses this dish, so linking it back would go in a circle.'
  const url = d.source?.url
  if (url && !/^https?:\/\//i.test(url)) return 'The source link must start with http:// or https://.'
  return null
}

export function changes(base: Dish, next: Dish): Partial<Dish> {
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(next) as (keyof Dish)[]) if (JSON.stringify(base[k]) !== JSON.stringify(next[k])) out[k] = next[k]
  return out as Partial<Dish>
}

export function isDirty(form: Form): boolean {
  const base = form.isNew ? emptyDish(form.base.titleId) : form.base
  return Object.keys(changes(base, toDish(form))).length > 0 || form.latin.trim() !== ''
}

/** A readable, unique id. Arabic names need the Latin search name, or they get a random one. */
export function newId(form: Form, taken: (id: string) => boolean): string {
  const slug = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const base = slug(form.latin) || slug(form.dish.name) || `dish-${uid().slice(0, 8)}`
  let id = base
  for (let n = 2; taken(id); n++) id = `${base}-${n}`
  return id
}

/** Puts {id} at the cursor, with spaces around it where needed. Returns the text and the new cursor. */
export function insertToken(text: string, at: number, id: string): { text: string; cursor: number } {
  const before = text.slice(0, at)
  const after = text.slice(at)
  const left = before && !/[\s(]$/.test(before) ? ' ' : ''
  const right = !after ? ' ' : /^[\s.,;:!?)]/.test(after) ? '' : ' '
  const token = `${left}{${id}}${right}`
  return { text: before + token + after, cursor: at + token.length }
}

/** Backspace right after {i1} removes the whole reference instead of breaking it. */
export function deleteWholeToken(prev: string, next: string, cursor: number): { text: string; cursor: number } | null {
  if (prev.length !== next.length + 1 || prev[cursor] !== '}' || prev.slice(0, cursor) + prev.slice(cursor + 1) !== next) return null
  const m = next.slice(0, cursor).match(/\{i\d+$/)
  if (!m) return null
  const start = cursor - m[0].length
  return { text: next.slice(0, start) + next.slice(cursor), cursor: start }
}

