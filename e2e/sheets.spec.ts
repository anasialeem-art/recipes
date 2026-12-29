import { expect, go, openApp, test } from './app'

test('a sheet keeps the page behind it out of reach and closes in every way', async ({ page, host }) => {
  await openApp(page, host, 'title/chicken')
  const opener = page.getByRole('button', { name: 'Time', exact: true })
  const sheet = page.getByRole('dialog', { name: 'Filters' })
  const pageIsInert = () => page.evaluate(() => document.getElementById('root')!.inert)

  const closers = [
    () => sheet.getByRole('button', { name: 'Close' }).click(),
    () => page.keyboard.press('Escape'),
    () => page.mouse.click(180, 20), // next to the sheet
    () => page.evaluate(() => history.back()), // Android back
  ]
  for (const close of closers) {
    await opener.click()
    await expect(sheet).toBeVisible()
    expect(await pageIsInert()).toBe(true)
    await close()
    await expect(sheet).toHaveCount(0)
    expect(await pageIsInert()).toBe(false)
    await expect(opener).toBeFocused()
    await expect(page.getByRole('heading', { level: 1, name: 'Chicken' })).toBeVisible()
  }
})

test('a sheet that is closing can be opened again right away', async ({ page, host }) => {
  await openApp(page, host, 'title/chicken')
  const sheet = page.getByRole('dialog', { name: 'Filters' })
  await page.getByRole('button', { name: 'Time', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(60)
  await page.getByRole('button', { name: 'Cuisine', exact: true }).click()
  await page.waitForTimeout(500)
  await expect(sheet).toBeVisible()
  await sheet.getByRole('button', { name: 'Asian' }).click()
  await sheet.getByRole('button', { name: 'Show 1 dish' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.locator('[data-dish]')).toHaveCount(1)
})

test('leaving through a sheet opens the dish, and back returns to the start', async ({ page, host }) => {
  await openApp(page, host)
  await page.getByRole('button', { name: 'Surprise me' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Open' }).click()
  await expect(page.getByRole('button', { name: 'Edit dish' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByText('Search 163 dishes')).toBeVisible()
  await go(page, 'settings')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
})
