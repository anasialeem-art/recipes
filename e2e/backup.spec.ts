import { expect, go, makePhoto, openApp, readDb, test } from './app'

test('export, clear all data, import: everything is back, photos included', async ({ page, context, host }) => {
  await openApp(page, host, 'edit/creme-caramel')
  await page.getByTestId('gallery').setInputFiles(await makePhoto(page, 1200, 800, '#c05020'))
  await expect(page.getByRole('button', { name: 'Remove photo' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Notes', exact: true }).fill('ملاحظة: Use the small ramekins')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Crème caramel' })).toBeVisible()

  await go(page, 'finish/creme-caramel')
  await page.getByTestId('gallery').setInputFiles(await makePhoto(page, 800, 1200, '#2060a0'))
  await expect(page.getByRole('button', { name: 'Remove photo' })).toBeVisible()
  await page.getByLabel('Note for next time').fill('Less vanilla')
  await page.getByRole('button', { name: 'Save to cook log' }).click()
  await expect(page.getByText('Cooked 2 times')).toBeVisible()

  // A dish that did not come with the app, and a draft.
  await go(page, 'new?title=desserts')
  await page.getByLabel('Name', { exact: true }).fill('أم علي')
  await page.getByLabel(/Latin letters/).fill('om-ali-test')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'أم علي' })).toBeVisible()
  await go(page, 'edit/om-ali-test')
  await page.getByRole('textbox', { name: 'Notes', exact: true }).fill('A draft')
  await expect.poll(async () => (await readDb(page)).drafts.length).toBe(1)

  await go(page, 'settings')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export everything' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^recipes-backup-\d{4}-\d\d-\d\d\.zip$/)
  const file = await download.path()
  const before = await readDb(page)
  expect(before.photos).toHaveLength(2)
  expect(before.dishes).toHaveLength(164)

  // "Clear data" in the Chrome settings: database, service worker and caches.
  await page.goto('about:blank')
  const cdp = await context.newCDPSession(page)
  await cdp.send('Storage.clearDataForOrigin', { origin: new URL(host.url).origin, storageTypes: 'all' })
  await openApp(page, host, 'dish/creme-caramel')
  await expect(page.getByText('Cooked 1 time', { exact: true })).toBeVisible()
  const empty = await readDb(page)
  expect(empty.photos).toHaveLength(0)
  expect(empty.dishes).toHaveLength(163)

  // Nothing is replaced before it was shown and confirmed.
  await go(page, 'settings')
  await page.getByTestId('import').setInputFiles(file)
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('row', { name: 'Dishes 163 164' })).toBeVisible()
  await expect(sheet.getByRole('row', { name: 'Photos 0 2' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Cancel' }).click()
  await expect(sheet).toBeHidden()
  expect((await readDb(page)).dishes).toHaveLength(163)

  await page.getByTestId('import').setInputFiles(file)
  await sheet.getByRole('button', { name: 'Replace' }).click()
  await expect(page.getByText('Import finished. 164 dishes and 2 photos are back.')).toBeVisible()
  const after = await readDb(page)
  for (const table of ['groups', 'titles', 'dishes', 'photos', 'drafts', 'cookSessions']) expect(after[table], table).toEqual(before[table])

  // And it can be seen, also after a restart.
  await go(page, 'dish/creme-caramel')
  await page.reload()
  await expect(page.getByText('Cooked 2 times')).toBeVisible()
  const pictures = page.locator('img[src^="blob:"]')
  await expect.poll(() => pictures.evaluateAll((all) => all.map((i) => [(i as HTMLImageElement).naturalWidth, (i as HTMLImageElement).naturalHeight]))).toEqual([[1200, 800], [800, 1200]])
})

test('a file that is not a backup changes nothing', async ({ page, host }) => {
  await openApp(page, host, 'settings')
  const before = await readDb(page)
  await page.getByTestId('import').setInputFiles({ name: 'other.zip', mimeType: 'application/zip', buffer: Buffer.from('nope') })
  await expect(page.getByRole('alert')).toContainText('Nothing was changed.')
  expect(await readDb(page)).toEqual(before)
})
