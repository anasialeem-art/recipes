import Dexie, { type EntityTable } from 'dexie'
import { migrate, SCHEMA_VERSION } from './migrations'
import type { CookSession, Dish, Draft, Group, Meta, Photo, Timer, Title } from './types'

class RecipesDb extends Dexie {
  groups!: EntityTable<Group, 'id'>
  titles!: EntityTable<Title, 'id'>
  dishes!: EntityTable<Dish, 'id'>
  photos!: EntityTable<Photo, 'id'>
  drafts!: EntityTable<Draft, 'key'>
  cookSessions!: EntityTable<CookSession, 'dishId'>
  timers!: EntityTable<Timer, 'id'>
  meta!: EntityTable<Meta, 'key'>

  constructor(name = 'recipes') {
    super(name)
    // Tables and indexes only. Changes to the records themselves go in migrations.ts.
    this.version(1).stores({
      groups: 'id',
      titles: 'id, groupId',
      dishes: 'id, titleId',
      photos: 'id',
      drafts: 'key',
      cookSessions: 'dishId',
      timers: 'id, endAt',
      meta: 'key',
    })
  }
}

export const db = new RecipesDb()

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value })

/**
 * Fills the database from dishes.json on the very first launch and never again.
 * The data and the "seeded" flag are written in one transaction, so the import
 * cannot stop halfway or run twice.
 */
export async function seedOnce(load: () => Promise<unknown>): Promise<boolean> {
  if (await getMeta('seeded')) return false
  const data = migrate((await load()) as Record<string, unknown>)
  return db.transaction('rw', db.groups, db.titles, db.dishes, db.meta, async () => {
    if (await getMeta('seeded')) return false
    await db.groups.bulkAdd(data.groups)
    await db.titles.bulkAdd(data.titles)
    await db.dishes.bulkAdd(data.dishes)
    await db.meta.bulkPut([
      { key: 'seeded', value: true },
      { key: 'schemaVersion', value: SCHEMA_VERSION },
      { key: 'firstLaunchAt', value: Date.now() },
    ])
    return true
  })
}

/** Brings records written by an older app version up to the current shape. */
export async function migrateStored(): Promise<void> {
  await db.transaction('rw', db.groups, db.titles, db.dishes, db.meta, async () => {
    const from = await getMeta<number>('schemaVersion')
    if (from === undefined || from === SCHEMA_VERSION) return
    const next = migrate({
      schemaVersion: from,
      groups: await db.groups.toArray(),
      titles: await db.titles.toArray(),
      dishes: await db.dishes.toArray(),
    })
    await db.groups.bulkPut(next.groups)
    await db.titles.bulkPut(next.titles)
    await db.dishes.bulkPut(next.dishes)
    await setMeta('schemaVersion', SCHEMA_VERSION)
  })
}

export async function initDb(): Promise<void> {
  await seedOnce(async () => (await import('../data/dishes.json')).default)
  await migrateStored()
}

/** Asks the browser not to evict our data. Chrome grants this to installed apps. */
export async function requestPersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  return (await navigator.storage.persisted()) || navigator.storage.persist()
}
