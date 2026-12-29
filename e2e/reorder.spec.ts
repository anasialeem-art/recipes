import type { Locator, Page } from '@playwright/test'
import { expect, openApp, readDb, test } from './app'

/** Drags with a finger, through real touch events. */
async function touchDrag(page: Page, from: Locator, to: Locator) {
  // Both in the middle of the screen, because the list scrolls by itself near the edges.
  await from.evaluate((el, other) => {
    const y = (e: Element) => e.getBoundingClientRect().top
    window.scrollBy(0, (y(el) + y(other!)) / 2 - innerHeight / 2)
  }, await to.elementHandle())
  const center = async (l: Locator) => { const b = (await l.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }
  const [a, b] = [await center(from), await center(to)]
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: a.x, y }] })
  await touch('touchStart', a.y)
  for (let i = 1; i <= 12; i++) {
    await touch('touchMove', a.y + ((b.y - a.y) * i) / 12)
    await page.waitForTimeout(16)
  }
  await touch('touchEnd')
  // For 50 ms after a drop, dnd-kit swallows clicks, so that letting go does not press anything.
  await page.waitForTimeout(150)
  await cdp.detach()
}

test('ingredients and steps are reordered by dragging', async ({ page, host }) => {
  await openApp(page, host, 'edit/creme-caramel')
  const names = page.getByLabel('Ingredient name')
  const nameValues = () => names.evaluateAll((all) => all.map((e) => (e as HTMLInputElement).value))
  const original = await nameValues()

  // "sugar" (row 2, after the Caramel heading) goes below "water".
  await touchDrag(page, page.getByRole('button', { name: 'Move ingredient row 2', exact: true }), page.getByRole('button', { name: 'Move ingredient row 3', exact: true }))
  await expect.poll(nameValues).toEqual([original[1], original[0], ...original.slice(2)])

  const steps = page.getByLabel(/^Step \d+ text$/)
  const stepValues = () => steps.evaluateAll((all) => all.map((e) => (e as HTMLTextAreaElement).value))
  const texts = await stepValues()
  await touchDrag(page, page.getByRole('button', { name: 'Move step 3', exact: true }), page.getByRole('button', { name: 'Move step 2', exact: true }))
  await expect.poll(stepValues).toEqual([texts[0], texts[2], texts[1], ...texts.slice(3)])

  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Crème caramel' })).toBeVisible()
  await page.reload()
  // The steps still name the right ingredients, and the timer moved along with its step.
  await expect(page.locator('[data-step="3"]')).toContainText('Melt 150 g sugar and 90 ml water')
  await expect(page.locator('[data-step="2"]')).toContainText('Pour the caramel')
  await expect(page.locator('[data-step="2"]').getByRole('button', { name: 'Start 15 min timer' })).toBeVisible()
  const dish = (await readDb(page)).dishes.find((d) => d.id === 'creme-caramel')
  expect(dish.ingredients.map((i: { id: string }) => i.id)).toEqual(['i2', 'i1', 'i3', 'i4', 'i5', 'i6', 'i7', 'i8', 'i9'])
})

test('rows can be moved with the keyboard too', async ({ page, host }) => {
  await openApp(page, host, 'edit/creme-caramel')
  const first = page.getByLabel('Step 1 text')
  const text = await first.inputValue()
  await page.getByRole('button', { name: 'Move step 1', exact: true }).focus()
  for (const key of ['Space', 'ArrowDown', 'Space']) {
    await page.keyboard.press(key)
    await page.waitForTimeout(300)
  }
  await expect(page.getByLabel('Step 2 text')).toHaveValue(text)
})
