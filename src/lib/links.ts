import type { Component, Dish, Ingredient } from './types'

type DishMap = Map<string, Pick<Dish, 'id' | 'components'>>

/** True if `from` uses `target`, directly or through other dishes. */
export function uses(dishes: DishMap, from: string, target: string): boolean {
  const seen = new Set<string>()
  const stack = [from]
  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    for (const c of dishes.get(id)?.components ?? []) {
      if (c.dishId === target) return true
      stack.push(c.dishId)
    }
  }
  return false
}

/** Linking `child` into `parent` would let a dish contain itself. */
export function wouldBeCircular(dishes: DishMap, parent: string, child: string): boolean {
  return parent === child || uses(dishes, child, parent)
}

/** The first dish that contains itself, or null. */
export function findCircular(dishes: DishMap): string | null {
  for (const id of dishes.keys()) if (uses(dishes, id, id)) return id
  return null
}

/** Servings of the linked dish needed while the parent is shown at `parentServings`. */
export function linkedServings(link: Component, parent: Pick<Dish, 'baseServings'>, parentServings: number): number {
  return ((link.servings ?? parent.baseServings) * parentServings) / parent.baseServings
}

/** Ingredients of the linked dish that this link asks for. */
export function linkedIngredients(link: Component, dish: Pick<Dish, 'ingredients'>): Ingredient[] {
  if (!link.sections?.length) return dish.ingredients
  const wanted = new Set(link.sections)
  return dish.ingredients.filter((i) => wanted.has(i.section ?? ''))
}

export const sectionsOf = (dish: Pick<Dish, 'ingredients'>) => [...new Set(dish.ingredients.map((i) => i.section ?? ''))]

export function groupBySection(ingredients: Ingredient[]): { section: string | null; items: Ingredient[] }[] {
  const out: { section: string | null; items: Ingredient[] }[] = []
  for (const i of ingredients) {
    const last = out[out.length - 1]
    if (last && last.section === i.section) last.items.push(i)
    else out.push({ section: i.section, items: [i] })
  }
  return out
}

export const usedIn = (dishes: Dish[], id: string) => dishes.filter((d) => d.components.some((c) => c.dishId === id))
export const hasRecipe = (d: Dish) => d.ingredients.length > 0 || d.steps.length > 0
