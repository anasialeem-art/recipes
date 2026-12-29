import { expect, go, makePhoto, openApp, readDb, test } from './app'
import { SHIPPED_LATER } from './build'

test('an edit survives a reload and an app update', async ({ page, browser, host }) => {
  await openApp(page, host, 'edit/creme-caramel')
  await page.getByRole('textbox', { name: 'Notes', exact: true }).fill('Use the small ramekins')
  await page.getByLabel('Ingredient name').first().fill('brown sugar')
  await page.getByLabel('Amount').first().fill('175')
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  const edited = async () => {
    await expect(page.getByRole('heading', { name: 'Crème caramel' })).toBeVisible()
    await expect(page.getByText('Use the small ramekins')).toBeVisible()
    await expect(page.locator('[data-step="2"]')).toContainText('175 g brown sugar')
  }
  await edited()
  await page.reload()
  await edited()
  const before = await readDb(page)

  // Version 2 goes online. The running app finds it and waits for a tap.
  host.version = 2
  await page.reload()
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
  await expect(page.getByText('A new version is ready.')).toBeVisible()
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Reload' }).click()
  await reloaded
  await edited()
  expect(await readDb(page)).toEqual(before)
  await go(page, 'settings')
  await expect(page.getByText('test 2')).toBeVisible()

  // Proof that version 2 really came with other dishes: a new phone gets those.
  const other = await browser.newPage()
  await other.goto(`${host.url}#/dish/creme-caramel`)
  await expect(other.getByRole('heading', { name: `${SHIPPED_LATER}: creme-caramel` })).toBeVisible()
  await other.close()
})

test('an unsaved draft survives closing the app', async ({ page, context, host }) => {
  await openApp(page, host, 'edit/creme-caramel')
  await page.getByRole('textbox', { name: 'Notes', exact: true }).fill('Not saved yet')
  await page.close({ runBeforeUnload: true })
  const again = await context.newPage()
  await again.goto(`${host.url}#/edit/creme-caramel`)
  await expect(again.getByText('Your unsaved draft is back.')).toBeVisible()
  await expect(again.getByRole('textbox', { name: 'Notes', exact: true })).toHaveValue('Not saved yet')
})

test('photos are added to a dish and to the cook log, and stored compressed', async ({ page, host }) => {
  await openApp(page, host, 'edit/creme-caramel')
  const big = await makePhoto(page, 4000, 3000, '#c05020')
  await page.getByTestId('gallery').setInputFiles(big)
  await expect(page.getByRole('button', { name: 'Remove photo' })).toBeVisible()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Crème caramel' })).toBeVisible()

  const pictures = page.locator('img[src^="blob:"]')
  const sizes = () => pictures.evaluateAll((all) => all.map((i) => [(i as HTMLImageElement).naturalWidth, (i as HTMLImageElement).naturalHeight]))
  await expect.poll(sizes).toEqual([[1600, 1200]])

  await go(page, 'finish/creme-caramel')
  await page.getByTestId('gallery').setInputFiles(await makePhoto(page, 900, 1200, '#2060a0'))
  await expect(page.getByRole('button', { name: 'Remove photo' })).toBeVisible()
  await page.getByRole('button', { name: 'Save to cook log' }).click()
  await expect(page.getByText('Cooked 2 times')).toBeVisible()

  // Both are still there after a reload. The dish keeps its own photo.
  await page.reload()
  await expect.poll(sizes).toEqual([[1600, 1200], [900, 1200]])
  const { photos } = await readDb(page)
  expect(photos).toHaveLength(2)
  for (const p of photos) {
    expect(p.full.type).toBe('image/webp')
    expect(p.thumb.size).toBeLessThanOrEqual(p.full.size)
  }

  // The list shows it too.
  await go(page, 'title/desserts')
  await expect(pictures).toHaveCount(1)
  await expect.poll(sizes).toEqual([[480, 360]])
})

test('a file that is not a photo is refused', async ({ page, host }) => {
  await openApp(page, host, 'edit/creme-caramel')
  await page.getByTestId('gallery').setInputFiles({ name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a photo') })
  await expect(page.getByRole('alert')).toHaveText('This file could not be read as a photo.')
  expect((await readDb(page)).photos).toHaveLength(0)
})
