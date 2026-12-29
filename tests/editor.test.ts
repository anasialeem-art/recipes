import { beforeAll, expect, test } from 'vitest'
import seed from '../src/data/dishes.json'
import { db, initDb } from '../src/lib/db'
import { deleteDish, updateDish } from '../src/lib/dishes'
import { changes, deleteWholeToken, emptyDish, insertToken, isDirty, newId, nextIngredientId, parseAmount, problem, removeRow, toDish, toForm } from '../src/lib/editor'
import { migrate } from '../src/lib/migrations'

const { dishes } = migrate(seed)
const map = new Map(dishes.map((d) => [d.id, d]))
const creme = map.get('creme-caramel')!

beforeAll(() => initDb())

test('opening and saving without edits changes nothing, for every dish', () => {
  for (const d of dishes) {
    expect(toDish(toForm(d))).toEqual(d)
    expect(isDirty(toForm(d))).toBe(false)
    expect(problem(toForm(d), map)).toBeNull()
  }
})

test('amounts', () => {
  expect(['1,5', '1.5', '1/2', '1 1/2', '1½', '½', ' '].map(parseAmount)).toEqual([1.5, 1.5, 0.5, 1.5, 1.5, 0.5, null])
  for (const bad of ['abc', '1/0', '1.2.3', '-1']) expect(parseAmount(bad)).toBeNaN()
})

test('moving an ingredient under another heading changes its section', () => {
  const f = toForm(creme)
  const [heading, sugar, ...rest] = f.rows
  const moved = toDish({ ...f, rows: [heading, ...rest, sugar] })
  expect(moved.ingredients.at(-1)).toMatchObject({ id: 'i1', section: 'Custard' })
})

test('removing an ingredient keeps its name in the steps, and its id is not reused wrongly', () => {
  const f = removeRow(toForm(creme), 'i1')
  expect(f.dish.steps[1].text).toContain('Melt sugar and {i2}')
  expect(nextIngredientId(f)).toBe('i10')
  expect(nextIngredientId(toForm(emptyDish('rice')))).toBe('i1')
})

test('problems that block saving', () => {
  const f = toForm(emptyDish('rice', 'X'), true)
  expect(problem(f, map)).toBeNull()
  expect(problem({ ...f, dish: { ...f.dish, name: ' ' } }, map)).toMatch(/name/)
  expect(problem({ ...f, dish: { ...f.dish, baseServings: 0 } }, map)).toMatch(/Servings/)
  expect(problem({ ...f, rows: [{ key: 'a', kind: 'item', id: 'i1', name: 'salt', amount: 'some', unit: 'g' }] }, map)).toMatch(/salt/)
  expect(problem({ ...f, dish: { ...f.dish, source: { name: '', url: 'javascript:alert(1)' } } }, map)).toMatch(/http/)
  const napoli = toForm(map.get('napoli')!)
  expect(problem({ ...napoli, dish: { ...napoli.dish, components: [{ dishId: 'chicken-parmesan' }] } }, map)).toMatch(/circle/)
})

test('ids for new dishes', () => {
  const f = toForm(emptyDish('rice', 'Crème Caramel'), true)
  expect(newId(f, (id) => map.has(id))).toBe('creme-caramel-2')
  const arabic = toForm(emptyDish('rice', 'ملوخية'), true)
  expect(newId({ ...arabic, latin: 'Molokhia' }, () => false)).toBe('molokhia')
  expect(newId(arabic, () => false)).toMatch(/^dish-/)
})

test('inserting and deleting ingredient references', () => {
  expect(insertToken('Melt slowly', 5, 'i1')).toEqual({ text: 'Melt {i1} slowly', cursor: 10 })
  expect(insertToken('Melt.', 4, 'i1')).toEqual({ text: 'Melt {i1}.', cursor: 9 })
  expect(insertToken('', 0, 'i1').text).toBe('{i1} ')
  expect(deleteWholeToken('Melt {i1} now', 'Melt {i1 now', 8)).toEqual({ text: 'Melt  now', cursor: 5 })
  expect(deleteWholeToken('Melt it', 'Melt i', 6)).toBeNull()
})

test('saving writes only edited fields, so changes made meanwhile survive', async () => {
  const f = toForm(creme)
  await updateDish(creme.id, { status: 'mastered' })
  await updateDish(creme.id, changes(f.base, toDish({ ...f, dish: { ...f.dish, notes: 'Less sugar' } })))
  expect(await db.dishes.get(creme.id)).toMatchObject({ status: 'mastered', notes: 'Less sugar' })
})

test('deleting a dish removes the links to it', async () => {
  await deleteDish('napoli')
  expect(await db.dishes.get('napoli')).toBeUndefined()
  expect((await db.dishes.get('chicken-parmesan'))!.components).toEqual([])
  expect((await db.dishes.get('fatta'))!.components).toHaveLength(2)
})
