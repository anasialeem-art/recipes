import { expect, go, openApp, readDb, test } from './app'

test('opens and works offline, with all 163 dishes under their titles', async ({ page, context, host }) => {
  await openApp(page, host)
  await expect(page.getByText('Search 163 dishes')).toBeVisible()
  await page.close()

  // Airplane mode, and the app was closed: a new page has only what is on the phone.
  await host.stop()
  await context.setOffline(true)
  const app = await context.newPage()
  await app.goto(host.url)
  await expect(app.getByText('Search 163 dishes')).toBeVisible()

  // The number of dishes on every title page adds up to all of them.
  const { titles, dishes } = await readDb(app)
  let total = 0
  for (const t of titles) {
    await go(app, `title/${t.id}`)
    await expect(app.getByRole('heading', { level: 1, name: t.name, exact: true })).toBeVisible()
    const names = dishes.filter((d) => d.titleId === t.id).map((d) => d.name)
    const cards = app.locator('main bdi')
    await expect(cards).toHaveCount(names.length)
    expect((await cards.allTextContents()).sort()).toEqual(names.sort())
    total += names.length
  }
  expect(total).toBe(163)

  // Searching by the Latin id, and the bundled Arabic font.
  await go(app, 'search')
  await app.getByLabel('Search dishes').fill('koshari')
  await expect(app.getByText('كشري', { exact: true })).toBeVisible()
  expect(await app.evaluate(async () => (await document.fonts.load('400 16px "IBM Plex Sans Arabic"', 'كشري')).map((f) => f.status))).toContain('loaded')

  // Scaling, and saving something.
  await go(app, 'dish/creme-caramel')
  await app.getByRole('button', { name: 'Fewer servings' }).click()
  await app.getByRole('button', { name: 'Fewer servings' }).click()
  await expect(app.locator('[data-step="2"]')).toContainText('100 g sugar')
  await app.getByRole('button', { name: 'Add to favorites' }).click()
  await expect(app.getByRole('button', { name: 'Remove from favorites' })).toBeVisible()
  await app.reload()
  await expect(app.getByRole('button', { name: 'Remove from favorites' })).toBeVisible()
})
