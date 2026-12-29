import { test as base, expect, type Page } from '@playwright/test'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize } from 'node:path'

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2',
}

/** Serves one of the two builds under /recipes/, like GitHub Pages. Can switch version and go away. */
export class Host {
  version = 1
  private server: Server
  url = ''

  constructor() {
    this.server = createServer((req, res) => {
      const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname)
      let file = join(`dist-e2e-${this.version}`, normalize(path.replace(/^\/recipes/, '')))
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
      if (!path.startsWith('/recipes/') || !existsSync(file)) return void res.writeHead(404).end()
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=0' })
      createReadStream(file).pipe(res)
    })
  }

  async start() {
    await new Promise<void>((done) => this.server.listen(0, '127.0.0.1', done))
    this.url = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}/recipes/`
  }

  /** No server at all: anything that is not on the phone fails. */
  async stop() {
    this.server.closeAllConnections()
    if (this.server.listening) await new Promise((done) => this.server.close(done))
  }
}

export const test = base.extend<{ host: Host; errors: void }>({
  host: async ({}, use) => {
    const host = new Host()
    await host.start()
    await use(host)
    await host.stop()
  },
  // An error that the app did not catch fails the test, whatever the test looks at.
  errors: [async ({ context }, use) => {
    const errors: string[] = []
    context.on('weberror', (e) => errors.push(String(e.error())))
    await use()
    expect(errors).toEqual([])
  }, { auto: true }],
})

/** Opens the app and waits until the service worker has stored all of it. */
export async function openApp(page: Page, host: Host, path = '') {
  await page.goto(`${host.url}#/${path}`)
  await page.evaluate(() => navigator.serviceWorker.ready)
}

/** Goes to a page of the running app, without loading it again. */
export const go = (page: Page, path: string) => page.evaluate((p) => { location.hash = `/${p}` }, path)

/** A real photo file, drawn in the browser. */
export async function makePhoto(page: Page, width: number, height: number, color: string) {
  const data = await page.evaluate(([w, h, c]) => {
    const canvas = document.createElement('canvas')
    Object.assign(canvas, { width: w, height: h })
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = c as string
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]
  }, [width, height, color] as const)
  return { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(data, 'base64') }
}

/** Everything stored in IndexedDB. Photos are given as type, size and a hash of their bytes. */
export function readDb(page: Page): Promise<Record<string, any[]>> {
  return page.evaluate(async () => {
    const wait = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
    const plain = async (v: any): Promise<any> => {
      if (v instanceof Blob) {
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await v.arrayBuffer()))
        return { type: v.type, size: v.size, hash: Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') }
      }
      if (Array.isArray(v)) return Promise.all(v.map(plain))
      if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await plain(x)])))
      return v
    }
    const idb = await wait(indexedDB.open('recipes'))
    const out: Record<string, any[]> = {}
    for (const name of Array.from(idb.objectStoreNames)) out[name] = await plain(await wait(idb.transaction(name).objectStore(name).getAll()))
    idb.close()
    return out
  })
}

export { expect }
