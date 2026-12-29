import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import type { CookLogEntry, CookSession, Dish } from './types'

export const useSessions = () => useLiveQuery(() => db.cookSessions.toArray())

/** Where the session is now, even if steps were edited or removed meanwhile. */
export function currentStep(session: CookSession, dish: Dish): number {
  const i = dish.steps.findIndex((s) => s.id === session.stepId)
  return i >= 0 ? i : Math.max(0, Math.min(session.stepIndex, dish.steps.length - 1))
}

/** Opens the saved session or starts a new one. */
export async function openSession(dish: Dish, servings: number): Promise<void> {
  await db.transaction('rw', db.cookSessions, async () => {
    const s = await db.cookSessions.get(dish.id)
    if (!s) await db.cookSessions.add({ dishId: dish.id, stepId: dish.steps[0].id, stepIndex: 0, servings, checked: [], updatedAt: Date.now() })
    else if (s.servings !== servings) await db.cookSessions.update(dish.id, { servings, updatedAt: Date.now() })
  })
}

export async function moveStep(dish: Dish, by: number): Promise<void> {
  await db.cookSessions.where('dishId').equals(dish.id).modify((s) => {
    const next = Math.max(0, Math.min(dish.steps.length - 1, currentStep(s, dish) + by))
    s.stepIndex = next
    s.stepId = dish.steps[next].id
    s.updatedAt = Date.now()
  })
}

export async function toggleChecked(dishId: string, key: string): Promise<void> {
  await db.cookSessions.where('dishId').equals(dishId).modify((s) => {
    s.checked = s.checked.includes(key) ? s.checked.filter((k) => k !== key) : [...s.checked, key]
  })
}

/** Saves a cook log entry, moves want-to-try to cooked and ends the session. Mastered stays mastered. */
export async function finishCooking(dishId: string, entry: CookLogEntry, asDishPhoto: boolean): Promise<void> {
  await db.transaction('rw', db.dishes, db.cookSessions, async () => {
    await db.dishes.where('id').equals(dishId).modify((d) => {
      d.cookLog.push(entry)
      if (d.status === 'want-to-try') d.status = 'cooked'
      if (asDishPhoto && entry.photo) d.photo = entry.photo
      d.updatedAt = Date.now()
    })
    await db.cookSessions.delete(dishId)
  })
}
