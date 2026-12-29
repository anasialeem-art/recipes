import type { Page } from '@playwright/test'
import { expect, go, openApp, test } from './app'

/** Notes every tone and vibration, and lets a test put the app in the background. */
const spy = (page: Page) => page.addInitScript(() => {
  const w = window as any
  w.tones = 0
  w.buzzes = 0
  const start = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (...a) { w.tones++; return start.apply(this, a) }
  navigator.vibrate = () => { w.buzzes++; return true }
  w.background = (hidden: boolean) => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
    Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }
})
const rung = (page: Page) => page.evaluate(() => [(window as any).tones, (window as any).buzzes] as [number, number])
const strip = (page: Page) => page.getByRole('region', { name: 'Timers' })

test.use({ permissions: ['notifications'] })

test.beforeEach(async ({ page, host }) => {
  await page.clock.install()
  await spy(page)
  await openApp(page, host, 'dish/creme-caramel')
})

test('a timer is visible everywhere, rings when it ends, and stops when dismissed', async ({ page }) => {
  await page.getByRole('button', { name: 'Start 15 min timer' }).click()
  await page.getByRole('button', { name: 'Start 1 h timer' }).click()
  await expect(strip(page).locator('[data-timer]')).toHaveCount(2)
  for (const path of ['', 'search', 'favorites', 'progress', 'settings', 'group/full-meals', 'title/desserts', 'edit/creme-caramel', 'finish/creme-caramel', 'cook/creme-caramel']) {
    await go(page, path)
    await expect(strip(page)).toBeVisible()
  }

  await page.clock.fastForward('14:30')
  expect(await rung(page)).toEqual([0, 0])
  await page.clock.runFor(35_000)
  await expect(strip(page)).toContainText('Done now')
  const [tones, buzzes] = await rung(page)
  expect(tones).toBeGreaterThan(0)
  expect(buzzes).toBeGreaterThan(0)
  await page.clock.runFor(6000)
  expect((await rung(page))[0], 'it keeps ringing').toBeGreaterThan(tones)

  await strip(page).getByRole('button', { name: 'Dismiss timer' }).click()
  await expect(strip(page).locator('[data-timer]')).toHaveCount(1)
  const quiet = await rung(page)
  await page.clock.runFor(10_000)
  expect(await rung(page)).toEqual(quiet)
})

test('an alarm nobody hears stops after a minute', async ({ page }) => {
  await page.getByRole('button', { name: 'Start 15 min timer' }).click()
  await expect(strip(page)).toBeVisible()
  await page.clock.fastForward('15:01')
  await page.clock.runFor(62_000)
  const after = await rung(page)
  expect(after[0]).toBeGreaterThan(30)
  await page.clock.runFor(20_000)
  expect(await rung(page)).toEqual(after)
  await expect(strip(page)).toContainText('Done 1 min ago')
})

test('a timer stays correct after the app was closed', async ({ page }) => {
  await page.getByRole('button', { name: 'Start 1 h timer' }).click()
  await expect(strip(page)).toBeVisible()
  await page.clock.fastForward('40:00')
  await page.reload()
  await expect(strip(page)).toContainText(/19:5\d|20:00/)

  // It ends while the app is not running, and says so on the next start.
  await page.goto('about:blank')
  await page.clock.fastForward('25:00')
  await page.goBack()
  await expect(strip(page)).toContainText('Done 5 min ago')
})

test('a timer that ends in the background shows a notification', async ({ page }) => {
  await page.getByRole('button', { name: 'Start 15 min timer' }).click()
  await expect(strip(page)).toBeVisible()
  const shown = () => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => `${n.title}: ${n.body}`))
  await page.evaluate(() => (window as any).background(true))
  await page.clock.fastForward('14:00')
  expect(await shown()).toEqual([])
  await page.clock.fastForward('01:05')
  await expect.poll(shown).toEqual(['Timer finished: Step 3, \u2068Crème caramel\u2069'])
})
