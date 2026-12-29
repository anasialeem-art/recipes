# Recipes

My recipe collection as an app for my phone. It works without internet, needs no account and sends nothing anywhere. It starts with 163 dishes, and I fill in the recipes as I cook.

- Dishes in 4 groups and 16 titles, with filters, search in English and Arabic, favorites and "Surprise me"
- Amounts that scale with the servings, also inside the steps, in g, ml, tsp and tbsp
- Recipes that use other recipes, like a sauce
- Cook mode with one step per screen, several timers, and a screen that stays on
- A cook log with rating, note and photo, and progress for every group
- A backup of everything in one file

## Put it on the phone

1. Open the address of the app in Chrome. On GitHub Pages it is `https://<account>.github.io/recipes/`.
2. Open the Chrome menu, tap **Add to Home screen**, then **Install**.
3. Open the app once while online and wait for "Ready to work offline."

When there is a new version, the app says so at the top. Tap **Reload** to get it. Updates never touch the recipes on the phone.

## Backup

Everything you enter exists only on the phone. Deleting the app's data in Chrome deletes your recipes.

- **Settings > Export everything** saves one `.zip` with all dishes, photos, drafts and the cook log. Copy it to another place too.
- **Settings > Import a backup** shows what will change, then replaces everything in the app.
- The app reminds you when the last export is more than 30 days old.

The data belongs to the web address. If the app moves to another address, it starts empty there: export at the old address first, then import at the new one.

## Timers

A timer is stored as its end time, so it stays correct when the app was closed or the phone slept.

| The phone | What happens when a timer ends |
|---|---|
| App open, screen on | Sound and vibration for up to a minute. Cook mode keeps the screen on. |
| Another app open | A notification, if you allowed them and Android has not paused the app |
| Screen off | Usually nothing until you open the app again |

A web app cannot ring reliably while the screen is off. For anything long, set an alarm on the phone too.

## Development

Needs Node 22 or 24.

```sh
npm ci
npm run dev       # development server, without the offline part
npm test          # unit tests: scaling, links, search, migrations, backup
npm run e2e       # tests in a real browser: offline, updates, photos, dragging, timers, backup
npm run build     # type check and production build in dist/
npm run preview   # serves dist/, with the offline part
npm run icons     # makes the app icons from public/favicon.svg
```

`npm run e2e` needs a browser once: `npx playwright install chromium`.

Built with React, TypeScript, Tailwind CSS, Vite and Dexie (IndexedDB).

| Folder | What is in it |
|---|---|
| `src/data/dishes.json` | The 163 dishes the app starts with |
| `src/lib` | Logic without screens: scaling, links, search, database, backup, timers |
| `src/components`, `src/pages` | The screens |
| `src/index.css` | Colors, type sizes and shared styles |
| `tests`, `e2e` | Unit tests, browser tests |
| `PRODUCT.md` | What the app is for and how it should look |

### Good to know before changing something

- `dishes.json` is read only once, on the first start. Changing it later does not reach a phone that already has data.
- To change the shape of the stored data, raise `SCHEMA_VERSION` in `src/lib/migrations.ts` and add a step. Never edit an old step: the same steps also bring old backups up to date.
- Linked recipes are never copied. A dish stores the link and how much is needed.
- Steps refer to ingredients as `{i1}`. The app shows the scaled amount and the name.

## Deployment

`.github/workflows/deploy.yml` tests the app and publishes it on every push to `main`. If a test fails, the version online stays as it is.

Set up once:

1. On the free GitHub plan, the repository must be public for GitHub Pages. That shows the code and the dish names, never the recipes on the phone.
2. In the repository, open **Settings > Pages** and choose **GitHub Actions** as the source.
3. Push to `main`, or start **Deploy** by hand in the **Actions** tab.

The build uses relative paths, so `dist/` also works on any other static host with HTTPS.
