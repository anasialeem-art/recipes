# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person, the owner, on one phone (Samsung S25, Chrome on Android, installed as a PWA). Used one-handed: at home when deciding what to cook, and in the kitchen with the phone on the counter and wet or floury hands.

## Product Purpose

A private recipe collection that works without internet. It starts with 163 dish names and almost no recipes. The owner fills in recipes, photos, ratings and notes while cooking through the list. Success: finding or picking a dish takes seconds, cooking from it is effortless, and nothing entered is ever lost.

## Positioning

A list of dishes to cook through, not a feed of other people's recipes. Every dish moves from want to try, to cooked, to mastered.

## Operating Context

- Decide: browse by group and title, filter, search, or ask for a surprise.
- Cook: one step per screen, timers, amounts scaled to the servings, screen stays on.
- Record: rating, photo and a note for next time after cooking.
- Keep: export and import one backup file.

## Capabilities and Constraints

- Offline after the first load. All fonts and assets are bundled. No server, login or analytics.
- 4 groups (Basics, Proteins, Full meals, Extras), 16 titles, 163 dishes.
- Bottom bar: Home, Search, Favorites, Progress.
- Groups are big tiles on Home. Dish rows show name, time and status. A photo the owner adds appears only on the dish page and in its cook log.
- Metric units only, never cups.
- Function, stored data and copy stay as they are when the look changes.

## Brand Commitments

- UI in English. Dish names stay exactly as written, many are Arabic only, never transliterated or translated.
- Everything is aligned left, Arabic names too.
- No em dashes in UI text.
- Light and dark mode.
- It should look as if Apple had made it: professional, quiet, precise. No pictures, no patterns, no illustrations. The model is Apple Health: every group owns one color that runs through its titles, icons, bars and buttons, and information sits in blocks with big numbers. Plain gray lists were rejected as too barebones.

## Evidence on Hand

- `src/data/dishes.json`: the real dish names. `creme-caramel` is the only complete recipe.
- No photos exist, and the owner does not need pictures. The design works with text alone and leaves no empty space for a missing photo. Adding a photo stays possible.

## Product Principles

1. The dish name is the content. Most screens are lists of names.
2. In the kitchen, size and clarity beat everything else.
3. A photo is a reward for having cooked something, never a requirement.
4. The app must not look like a template. The owner rejected generic rounded cards, pills and icon tiles as sloppy.

## Accessibility & Inclusion

Large touch targets, readable from an arm's length in cook mode, WCAG AA contrast in both themes.
