import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, setMeta } from './db'
import { findCircular, hasRecipe } from './links'
import { migrate, SCHEMA_VERSION, type DataSet } from './migrations'
import { STATUSES, TIMES, type CookSession, type Dish, type Draft, type Photo } from './types'
import { localDate } from './util'

// One .zip with data.json and the photos. Running timers are the only thing
// left out, because their end times make no sense later.

const APP = 'recipes'
interface PhotoEntry { id: string; createdAt: number; type: string; full: string; thumb: string }
interface BackupData extends DataSet { app: string; exportedAt: number; drafts: Draft[]; cookSessions: CookSession[]; photos: PhotoEntry[] }

export interface Summary { dishes: number; recipes: number; photos: number; cooks: number; drafts: number }
export interface ParsedBackup { exportedAt: number; data: DataSet; drafts: Draft[]; cookSessions: CookSession[]; photos: Photo[]; summary: Summary }

const summarize = (dishes: Dish[], photos: number, drafts: number): Summary => ({
  dishes: dishes.length,
  recipes: dishes.filter(hasRecipe).length,
  photos,
  cooks: dishes.reduce((n, d) => n + d.cookLog.length, 0),
  drafts,
})

const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }
const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer())

export async function createBackup(): Promise<Blob> {
  // One transaction, so the backup is a consistent snapshot.
  const [groups, titles, dishes, drafts, cookSessions, photos] = await db.transaction('r', [db.groups, db.titles, db.dishes, db.drafts, db.cookSessions, db.photos], () =>
    Promise.all([db.groups.toArray(), db.titles.toArray(), db.dishes.toArray(), db.drafts.toArray(), db.cookSessions.toArray(), db.photos.toArray()]))
  const files: Zippable = {}
  const entries: PhotoEntry[] = []
  for (const p of photos) {
    const ext = EXT[p.full.type] ?? 'img'
    const e = { id: p.id, createdAt: p.createdAt, type: p.full.type, full: `photos/${p.id}.${ext}`, thumb: `photos/${p.id}-small.${ext}` }
    files[e.full] = [await bytes(p.full), { level: 0 }] // photos are already compressed
    files[e.thumb] = [await bytes(p.thumb), { level: 0 }]
    entries.push(e)
  }
  const data: BackupData = { app: APP, schemaVersion: SCHEMA_VERSION, exportedAt: Date.now(), groups, titles, dishes, drafts, cookSessions, photos: entries }
  files['data.json'] = strToU8(JSON.stringify(data, null, 1))
  return new Blob([zipSync(files) as BlobPart], { type: 'application/zip' })
}

export const backupName = () => `recipes-backup-${localDate()}.zip`

/** Reads and checks a backup without changing anything. Throws a readable error if it is not usable. */
export async function readBackup(file: Blob): Promise<ParsedBackup> {
  let files: Record<string, Uint8Array>
  let raw: BackupData
  try {
    files = unzipSync(await bytes(file))
    raw = JSON.parse(strFromU8(files['data.json']))
  } catch {
    throw new Error('This file is not a recipes backup, or it is damaged.')
  }
  if (raw?.app !== APP || !Array.isArray(raw.groups) || !Array.isArray(raw.dishes) || !Array.isArray(raw.photos)) throw new Error('This file is not a recipes backup.')
  const { groups, titles, dishes } = migrate(raw)
  check({ schemaVersion: SCHEMA_VERSION, groups, titles, dishes })
  const photos = raw.photos.map((p): Photo => {
    const [full, thumb] = [files[p.full], files[p.thumb]]
    if (!full || !thumb) throw new Error('The backup is incomplete: a photo is missing.')
    return { id: p.id, createdAt: p.createdAt, full: new Blob([full as BlobPart], { type: p.type }), thumb: new Blob([thumb as BlobPart], { type: p.type }) }
  })
  const known = new Set(dishes.map((d) => d.id))
  return {
    exportedAt: raw.exportedAt,
    data: { schemaVersion: SCHEMA_VERSION, groups, titles, dishes },
    drafts: raw.drafts ?? [],
    cookSessions: (raw.cookSessions ?? []).filter((s) => known.has(s.dishId)),
    photos,
    summary: summarize(dishes, photos.length, raw.drafts?.length ?? 0),
  }
}

/** Everything the screens rely on. A file that fails here is refused as a whole. */
function check({ groups, titles, dishes }: DataSet) {
  const bad = (what: string): never => { throw new Error(`The backup is damaged: ${what}.`) }
  const ids = (list: { id: string }[], what: string) => {
    const set = new Set(list.map((x) => x?.id))
    if (set.size !== list.length || list.some((x) => typeof x?.id !== 'string' || !x.id)) bad(`${what} without a unique id`)
    return set
  }
  const groupIds = ids(groups, 'groups')
  const titleIds = ids(titles, 'titles')
  const dishIds = ids(dishes, 'dishes')
  if (titles.some((t) => !groupIds.has(t.groupId))) bad('a title belongs to no group')
  for (const d of dishes) {
    if (typeof d.name !== 'string' || !titleIds.has(d.titleId)) bad(`the dish "${d.id}" has no name or title`)
    if (!(d.baseServings > 0) || !TIMES.includes(d.time) || !STATUSES.includes(d.status) || typeof d.cuisine !== 'string' || typeof d.notes !== 'string') bad(`the dish "${d.id}" has invalid fields`)
    if (![d.proteins, d.carbs, d.ingredients, d.steps, d.components, d.cookLog].every(Array.isArray)) bad(`the dish "${d.id}" is incomplete`)
    if (d.ingredients.some((i) => typeof i.id !== 'string' || typeof i.name !== 'string') || d.steps.some((s) => typeof s.id !== 'string' || typeof s.text !== 'string')) bad(`the recipe of "${d.id}" is incomplete`)
    if (d.cookLog.some((e) => typeof e.id !== 'string' || typeof e.date !== 'string' || typeof e.note !== 'string')) bad(`the cook log of "${d.id}" is incomplete`)
    if (d.components.some((c) => !dishIds.has(c.dishId))) bad(`"${d.id}" links to a dish that is not there`)
  }
  const loop = findCircular(new Map(dishes.map((d) => [d.id, d])))
  if (loop) bad(`"${loop}" links to itself in a circle`)
}

/** What is on the phone now, and which dishes the import would take away. */
export async function compareWithCurrent(b: ParsedBackup): Promise<{ now: Summary; lost: string[]; newer: string[] }> {
  const dishes = await db.dishes.toArray()
  const theirs = new Map(b.data.dishes.map((d) => [d.id, d]))
  return {
    now: summarize(dishes, await db.photos.count(), await db.drafts.count()),
    lost: dishes.filter((d) => !theirs.has(d.id)).map((d) => d.name),
    newer: dishes.filter((d) => d.updatedAt > b.exportedAt && theirs.has(d.id)).map((d) => d.name),
  }
}

/** Replaces everything in one transaction. If anything fails, the current data stays as it is. */
export async function importBackup(b: ParsedBackup): Promise<void> {
  await db.transaction('rw', [db.groups, db.titles, db.dishes, db.drafts, db.cookSessions, db.photos, db.timers, db.meta], async () => {
    for (const t of [db.groups, db.titles, db.dishes, db.drafts, db.cookSessions, db.photos, db.timers]) await t.clear()
    await db.groups.bulkAdd(b.data.groups)
    await db.titles.bulkAdd(b.data.titles)
    await db.dishes.bulkAdd(b.data.dishes)
    await db.drafts.bulkAdd(b.drafts)
    await db.cookSessions.bulkAdd(b.cookSessions)
    await db.photos.bulkAdd(b.photos)
    await setMeta('schemaVersion', SCHEMA_VERSION)
    await setMeta('lastExportAt', b.exportedAt)
  })
}

const DAY = 86_400_000
export const REMIND_AFTER_DAYS = 30

/** Days since the last export (or since the first launch) if that is too long ago, else null. */
export function backupOverdue(m: { lastExportAt?: number; firstLaunchAt?: number; snoozedUntil?: number }, now = Date.now()): number | null {
  const since = m.lastExportAt ?? m.firstLaunchAt
  if (since === undefined || now < (m.snoozedUntil ?? 0)) return null
  return now - since > REMIND_AFTER_DAYS * DAY ? Math.floor((now - since) / DAY) : null
}

export function useBackupInfo() {
  return useLiveQuery(async () => {
    const m = Object.fromEntries((await db.meta.toArray()).map((x) => [x.key, x.value]))
    return { lastExportAt: m.lastExportAt as number | undefined, firstLaunchAt: m.firstLaunchAt as number | undefined, snoozedUntil: m.backupSnoozedUntil as number | undefined }
  })
}
export const snoozeReminder = () => setMeta('backupSnoozedUntil', Date.now() + 3 * DAY)
