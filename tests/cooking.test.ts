import { beforeEach, expect, test } from 'vitest'
import { currentStep, finishCooking, moveStep, openSession } from '../src/lib/cooking'
import { db, initDb } from '../src/lib/db'

beforeEach(async () => { await db.delete(); await db.open(); await initDb() })
const entry = { id: 'x', date: '2026-12-29', rating: 4, note: 'More salt', photo: null }

test('finishing logs the cook and moves want-to-try to cooked', async () => {
  await finishCooking('basmati', entry, false)
  expect(await db.dishes.get('basmati')).toMatchObject({ status: 'cooked', cookLog: [entry] })
})

test('mastered stays mastered, and the photo can become the dish photo', async () => {
  await db.dishes.update('basmati', { status: 'mastered' })
  await finishCooking('basmati', { ...entry, photo: 'p1' }, true)
  expect(await db.dishes.get('basmati')).toMatchObject({ status: 'mastered', photo: 'p1' })
})

test('the place in a recipe is kept, also when steps are edited', async () => {
  const dish = (await db.dishes.get('creme-caramel'))!
  await openSession(dish, 4)
  await Promise.all([moveStep(dish, 1), moveStep(dish, 1)])
  await openSession(dish, 4)
  const s = (await db.cookSessions.get(dish.id))!
  expect([s.stepId, s.servings]).toEqual(['s3', 4])
  expect(currentStep(s, { ...dish, steps: dish.steps.slice(1) })).toBe(1)
  expect(currentStep(s, { ...dish, steps: dish.steps.slice(0, 2) })).toBe(1)
  await moveStep(dish, 99)
  expect((await db.cookSessions.get(dish.id))!.stepIndex).toBe(8)
  await finishCooking(dish.id, entry, false)
  expect(await db.cookSessions.count()).toBe(0)
})
