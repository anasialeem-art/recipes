import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { beforeEach, expect, test } from 'vitest'
import seed from '../src/data/dishes.json'
import { backupOverdue, compareWithCurrent, createBackup, importBackup, readBackup } from '../src/lib/backup'
import { db, initDb } from '../src/lib/db'
import { updateDish } from '../src/lib/dishes'

const reset = async () => { await db.delete(); await db.open() }
beforeEach(async () => { await reset(); await initDb() })

const full = new Uint8Array([1, 2, 3, 250, 0, 9])
async function fill() {
  await db.photos.add({ id: 'p1', full: new Blob([full], { type: 'image/webp' }), thumb: new Blob([new Uint8Array([7])], { type: 'image/webp' }), createdAt: 5 })
  await updateDish('koshari', { photo: 'p1', notes: 'بصل كتير', favorite: true, cookLog: [{ id: 'a', date: '2026-12-01', rating: 5, note: 'حلو', photo: 'p1' }] })
  await db.drafts.add({ key: 'dish:basmati', data: { x: 1 }, updatedAt: 1 })
  await db.cookSessions.add({ dishId: 'creme-caramel', stepId: 's2', stepIndex: 1, servings: 4, checked: [], updatedAt: 1 })
}
const dump = async () => ({
  groups: await db.groups.toArray(), titles: await db.titles.toArray(), dishes: await db.dishes.toArray(), drafts: await db.drafts.toArray(), sessions: await db.cookSessions.toArray(),
  photos: await Promise.all((await db.photos.toArray()).map(async (p) => ({ id: p.id, createdAt: p.createdAt, type: p.full.type, full: [...new Uint8Array(await p.full.arrayBuffer())], thumb: [...new Uint8Array(await p.thumb.arrayBuffer())] }))),
})
/** Rewrites data.json inside a backup. */
async function tamper(zip: Blob, change: (d: any) => void): Promise<Blob> {
  const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
  const data = JSON.parse(strFromU8(files['data.json']))
  change(data)
  files['data.json'] = strToU8(JSON.stringify(data))
  return new Blob([zipSync(files) as BlobPart])
}

test('export, clear, import: everything is back, photos included', async () => {
  await fill()
  const before = await dump()
  expect(before.photos[0].full).toEqual([...full])
  const zip = await createBackup()
  await reset()
  expect(await db.dishes.count()).toBe(0)
  await importBackup(await readBackup(zip))
  expect(await dump()).toEqual(before)
})

test('import replaces what was added later, and says so first', async () => {
  await fill()
  const b = await readBackup(await createBackup())
  await new Promise((r) => setTimeout(r, 5))
  await db.dishes.add({ ...(await db.dishes.get('basmati'))!, id: 'extra', name: 'Extra' })
  await updateDish('koshari', { notes: 'changed' })
  expect(b.summary).toMatchObject({ dishes: 163, recipes: 1, photos: 1, cooks: 2, drafts: 1 })
  expect(await compareWithCurrent(b)).toMatchObject({ now: { dishes: 164 }, lost: ['Extra'], newer: ['كشري'] })
  await importBackup(b)
  expect(await db.dishes.get('extra')).toBeUndefined()
  expect((await db.dishes.get('koshari'))!.notes).toBe('بصل كتير')
})

test('unusable files are refused', async () => {
  await fill()
  const zip = await createBackup()
  await expect(readBackup(new Blob(['hello']))).rejects.toThrow(/not a recipes backup/)
  await expect(readBackup(new Blob([zipSync({ 'other.txt': strToU8('x') }) as BlobPart]))).rejects.toThrow(/not a recipes backup/)
  await expect(tamper(zip, (d) => { d.schemaVersion = 99 }).then(readBackup)).rejects.toThrow(/newer version/)
  await expect(tamper(zip, (d) => { d.photos[0].full = 'nope' }).then(readBackup)).rejects.toThrow(/photo is missing/)
  await expect(tamper(zip, (d) => { d.dishes[0].titleId = 'nope' }).then(readBackup)).rejects.toThrow(/damaged/)
  await expect(tamper(zip, (d) => { d.dishes.find((x: any) => x.id === 'napoli').components = [{ dishId: 'arrabbiata' }] }).then(readBackup)).rejects.toThrow(/circle/)
})

test('a failing import leaves the current data untouched', async () => {
  await fill()
  const b = await readBackup(await createBackup())
  const before = await dump()
  b.photos.push(b.photos[0]) // duplicate key: fails late in the transaction
  await expect(importBackup(b)).rejects.toThrow()
  expect(await dump()).toEqual(before)
})

test('a backup in the first schema version still imports', async () => {
  const old = zipSync({ 'data.json': strToU8(JSON.stringify({ ...seed, app: 'recipes', exportedAt: 1, photos: [] })) })
  await importBackup(await readBackup(new Blob([old as BlobPart])))
  expect((await db.dishes.get('creme-caramel'))!.steps[0].id).toBe('s1')
})

test('reminder after 30 days', () => {
  const day = 86_400_000
  expect(backupOverdue({ firstLaunchAt: 0 }, 30 * day)).toBeNull()
  expect(backupOverdue({ firstLaunchAt: 0 }, 31 * day)).toBe(31)
  expect(backupOverdue({ firstLaunchAt: 0, lastExportAt: 20 * day }, 31 * day)).toBeNull()
  expect(backupOverdue({ firstLaunchAt: 0, snoozedUntil: 33 * day }, 31 * day)).toBeNull()
})
