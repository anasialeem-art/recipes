# Build my recipe app

Build an offline recipe app for my phone (Samsung S25, Chrome on Android). It is an installable PWA, for me only: no server, no login, no analytics. `dishes.json` in this folder holds the structure and all 163 dishes. Almost all of them have no recipe yet, because I fill them in as I cook. `creme-caramel` is complete, so use it to test every feature.

Before you write code, show me a short plan with your choice of stack and the data model. Wait for my OK.

## Data

- Import `dishes.json` into IndexedDB on first launch only. After that, IndexedDB is the source of truth. An app update must never overwrite my edits.
- Request persistent storage. Store photos as compressed blobs.
- Keep `schemaVersion` and write migrations when the schema changes.
- `titleId` puts a dish in exactly one title. Everything else (cuisine, proteins, carbs, time, status) is a filter.
- `time`: quick = under 30 min, medium = 30 to 60, long = over 60.
- `status`: want-to-try, cooked, mastered.
- `components` links to other dishes used inside this one. Example: chicken parmesan uses napoli. Never copy the linked recipe. An optional `servings` on a link says how much of it is needed; without it, use the parent's servings. Block circular links.
- Steps refer to ingredients as `{i1}`. Show them as the scaled amount plus name, for example "150 g sugar".

## Screens

Bottom bar: Home, Search, Favorites, Progress.

1. **Home:** the 4 groups as big tiles, a search bar, a "Surprise me" button.
2. **Group:** its titles with the number of dishes in each.
3. **Dish list:** cards with photo, name, time and status. Filter chips for cuisine, protein, carb, time and status. Several can be active at once. Hide filters that make no sense for that title.
4. **Dish page:** photo, time, servings, ingredients by section, linked recipes, steps, notes, cook log, status, favorite. If there is no recipe yet, show a clear "Add recipe" button instead of empty sections.
5. **Add / edit dish:** every field, including reordering ingredients and steps, inserting an ingredient into a step by tapping it, and picking linked recipes by search. Autosave a draft.
6. **Progress:** cooked and mastered out of the total, overall and per title.

"Surprise me" picks from the current filters and favors dishes I have not cooked.

## Cooking features

- **Scaling:** servings stepper plus quick 0.5x, 1x, 1.5x and 2x. Weights in grams, liquids in ml, small amounts in tsp and tbsp. Never cups. Round sensibly (no 132.5 g, no 1.37 eggs). Timers do not scale.
- **Cook mode:** one step per screen in large text, big next and back areas, ingredients one tap away, screen stays on (Wake Lock). Keep my place if I leave the app.
- **Timers:** start from the step, several at once, visible on every screen. Save the end time so they stay correct after the app was in the background. Tell me honestly in the plan what a PWA can and cannot do about alarms while the screen is off.
- **Finish cooking:** asks for a rating, photo and note for next time, saves them to the cook log and moves want-to-try to cooked.

## Arabic names

- Many dish names are Arabic only. Show them exactly as written, with no transliteration or translation next to them.
- The UI is English and everything is aligned left, Arabic names too. Isolate them (`<bdi>`) so they never flip the layout.
- Use a font that renders Arabic well, bundled for offline use.
- Search works in Arabic and ignores hamza, ta marbuta, alef maqsura and diacritics differences. Also match the Latin `id`, so "koshari" finds كشري.

## Backup

- Export everything, photos included, to one file, and import it again. Show what an import will replace before it runs.
- Remind me if the last export is more than 30 days old.

## Design

Clean, mobile first, made for one-handed use, light and dark mode. Food photos carry the look, so give dishes without a photo a nice placeholder. Large touch targets, especially in cook mode. No em dashes in any UI text.

## Not in version 1

Do not build these, but do not block them in the data model: "matches well with" (two-way links between dishes), "what can I cook" from my fridge, shopping list, recipe import from a link, meal planning, calories.

## Done when

- The app installs, opens and works in airplane mode.
- All 163 dishes appear under the right title.
- Crème caramel scaled from 6 to 4 servings shows 100 g sugar in the caramel, also inside the steps.
- An edited dish survives a reload and an app update.
- Export, clear the data, import: everything is back, photos included.
- Tests cover scaling, circular links, Arabic search, and export and import.

Build it in small steps and commit after each one. At the end, tell me the easiest free way to host it so I can install it on my phone.
