import type { Dish } from './types'

/**
 * Folds spelling differences: accents, Arabic diacritics and tatweel, all hamza
 * forms, ta marbuta and alef maqsura. NFD splits أ إ آ ؤ ئ into a base letter
 * plus a mark, so removing marks handles them together with è and ü.
 */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[ـء]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىی]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function score(text: string, query: string): number {
  if (text === query) return 4
  if (text.startsWith(query)) return 3
  if (` ${text}`.includes(` ${query}`)) return 2
  return text.includes(query) ? 1 : 0
}

/** Matches the name and the Latin id. Every word of the query must appear. Best matches first. */
export function searchDishes<T extends Pick<Dish, 'id' | 'name'>>(dishes: T[], query: string): T[] {
  const q = normalize(query)
  if (!q) return []
  const words = q.split(' ')
  return dishes
    .map((dish) => {
      const name = normalize(dish.name)
      const id = normalize(dish.id)
      const all = `${name} ${id} ${id.replaceAll(' ', '')}`
      return { dish, s: words.every((w) => all.includes(w)) ? 1 + Math.max(score(name, q), score(id, q)) : 0 }
    })
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s || a.dish.name.localeCompare(b.dish.name))
    .map((r) => r.dish)
}
