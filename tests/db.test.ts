import { beforeEach, expect, test } from 'vitest'
import seed from '../src/data/dishes.json'
import { db, getMeta, initDb, migrateStored, seedOnce, setMeta } from '../src/lib/db'
import { migrate, SCHEMA_VERSION } from '../src/lib/migrations'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

test('first launch imports all 163 dishes under valid titles', async () => {
  await initDb()
  const [groups, titles, dishes] = await Promise.all([db.groups.toArray(), db.titles.toArray(), db.dishes.toArray()])
  expect([groups.length, titles.length, dishes.length]).toEqual([4, 16, 163])
  const expected = new Map(seed.dishes.map((d) => [d.id, d.titleId]))
  for (const d of dishes) expect(d.titleId).toBe(expected.get(d.id))
  expect(titles.every((t) => groups.some((g) => g.id === t.groupId))).toBe(true)
})

test('later launches never touch edits, even with a different dishes.json', async () => {
  await initDb()
  await db.dishes.update('basmati', { name: 'My rice' })
  await db.dishes.delete('couscous')
  await initDb()
  expect(await seedOnce(async () => seed)).toBe(false)
  expect((await db.dishes.get('basmati'))?.name).toBe('My rice')
  expect(await db.dishes.count()).toBe(162)
})

test('a failed first import leaves nothing behind and can run again', async () => {
  const broken = { ...seed, dishes: [seed.dishes[0], seed.dishes[0]] }
  await expect(seedOnce(async () => broken)).rejects.toThrow()
  expect(await db.groups.count()).toBe(0)
  expect(await seedOnce(async () => seed)).toBe(true)
})

test('two launches at the same time import once', async () => {
  const r = await Promise.all([seedOnce(async () => seed), seedOnce(async () => seed)])
  expect(r.filter(Boolean)).toHaveLength(1)
  expect(await db.dishes.count()).toBe(163)
})

test('migration adds stable ids and refuses newer data', () => {
  const d = migrate(seed).dishes.find((x) => x.id === 'creme-caramel')!
  expect(d.steps.map((s) => s.id)).toEqual(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'])
  expect(d.cookLog[0].id).toBe('log1')
  expect(() => migrate({ ...seed, schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/newer version/)
  expect(() => migrate({})).toThrow()
})

test('stored data at the current version is left alone', async () => {
  await initDb()
  await migrateStored()
  expect(await getMeta('schemaVersion')).toBe(SCHEMA_VERSION)
  await setMeta('schemaVersion', SCHEMA_VERSION + 1)
  await expect(migrateStored()).rejects.toThrow(/newer version/)
})
