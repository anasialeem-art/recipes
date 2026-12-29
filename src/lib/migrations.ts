import type { Dish, Group, Title } from './types'

// Data migrations. `schemaVersion` describes the shape of the stored records.
// The same chain runs on the first import of dishes.json, on data already in
// IndexedDB after an app update, and on old backups.
//
// To change the shape: raise SCHEMA_VERSION and add a step that turns version
// n-1 into n. Never edit an old step. Dexie versions in db.ts only cover tables
// and indexes.

export const SCHEMA_VERSION = 2

export interface DataSet {
  schemaVersion: number
  groups: Group[]
  titles: Title[]
  dishes: Dish[]
}

type Raw = Record<string, any>

const STEPS: Record<number, (d: Raw) => Raw> = {
  // 1 is the dishes.json format: titles nested in groups, no ids on steps and log entries.
  2: (d) => ({
    ...d,
    groups: d.groups.map((g: Raw, order: number) => ({ id: g.id, name: g.name, order })),
    titles: d.groups.flatMap((g: Raw) => g.titles.map((t: Raw, order: number) => ({ id: t.id, groupId: g.id, name: t.name, order }))),
    dishes: d.dishes.map((x: Raw) => ({
      ...x,
      steps: x.steps.map((s: Raw, i: number) => ({ ...s, id: `s${i + 1}` })),
      cookLog: x.cookLog.map((e: Raw, i: number) => ({ ...e, id: `log${i + 1}` })),
      updatedAt: 0,
    })),
  }),
}

export function migrate(data: Raw): DataSet {
  const from = data?.schemaVersion
  if (!Number.isInteger(from) || from < 1) throw new Error('This data has no valid schemaVersion.')
  if (from > SCHEMA_VERSION) throw new Error('This data comes from a newer version of the app. Update the app first.')
  let d = data
  for (let v = from + 1; v <= SCHEMA_VERSION; v++) d = { ...STEPS[v](d), schemaVersion: v }
  return d as DataSet
}
