import { db } from './db'
import type { Dish } from './types'

/** Changes some fields of a stored dish. */
export async function updateDish(id: string, change: Partial<Dish> | ((d: Dish) => void)): Promise<void> {
  await db.dishes.where('id').equals(id).modify((d) => {
    if (typeof change === 'function') change(d)
    else Object.assign(d, change)
    d.updatedAt = Date.now()
  })
}

/** Deletes a dish, the links to it, and everything that only belongs to it. */
export async function deleteDish(id: string): Promise<void> {
  await db.transaction('rw', [db.dishes, db.drafts, db.cookSessions, db.timers], async () => {
    await db.dishes.delete(id)
    await db.dishes.filter((d) => d.components.some((c) => c.dishId === id)).modify((d) => {
      d.components = d.components.filter((c) => c.dishId !== id)
      d.updatedAt = Date.now()
    })
    await db.drafts.bulkDelete([`dish:${id}`, `finish:${id}`])
    await db.cookSessions.delete(id)
    await db.timers.filter((t) => t.dishId === id).delete()
  })
  // Its photos are cleaned up at the next start (removeUnusedPhotos).
}
