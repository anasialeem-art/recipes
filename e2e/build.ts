import { build, type Plugin } from 'vite'

/** The dish names and recipe a later app version ships with. None of it may reach a phone that already has data. */
export const SHIPPED_LATER = 'Shipped with version 2'

/** Two real production builds: the app, and a later version of it with a changed dishes.json. */
export default async function setup() {
  const changedDishes: Plugin = {
    name: 'changed-dishes',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/dishes.json')) return
      const data = JSON.parse(code)
      for (const d of data.dishes) Object.assign(d, { name: `${SHIPPED_LATER}: ${d.id}`, notes: SHIPPED_LATER, steps: [] })
      return JSON.stringify(data)
    },
  }
  for (const [version, plugins] of [['1', []], ['2', [changedDishes]]] as const) {
    process.env.OUT_DIR = `dist-e2e-${version}`
    process.env.APP_BUILD = `test ${version}`
    await build({ logLevel: 'warn', plugins: [...plugins] })
  }
}
