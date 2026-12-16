# Marvel multiverse graph

[![Marvel multiverse graph](site/og.jpg)](https://mcugraph.vercel.app)

**Live:** [mcugraph.vercel.app](https://mcugraph.vercel.app) · Turkish and English (TR/EN toggle, or `#en` / `#tr` in the URL)

What led to what? Cause-and-effect chains across Marvel films and series: MCU Phases 1–6, Netflix and ABC series, Fox, Sony and the animated shows. 106 titles, 291 events, 227 characters.

## Views

- **Chain** (main screen): pick an event to see the events that led to it on the left and what it caused on the right, step by step, with the reason for every link. On a phone the same chain runs top to bottom.
- **Story lines**: character, title, universe, organization, place and object pages list their events in story order.
- **From A to B**: the shortest chain between any two nodes, with the reason for each step.
- **Overview**: the whole network on one map, colored by saga and universe group.
- **All characters**: every character grouped by saga and universe, with a filter.

Every page has its own address (for example `/#iw.snap`), so links can be shared and the back button works.

## Groups

Map and card colors come from fixed saga and universe groups, defined in `site/graph-core.js` (`groups`):
MCU Phases 1–3 (Infinity Saga), Phases 4–6 (Multiverse Saga), Netflix and ABC series, Fox universes and Blade, Sony Spider-Man universes, and animated series.
A title belongs to its phase or studio, an event to its title, and a character, place or object to the group most of its events fall in (ties go to the earlier group).

## Structure

- `src/*.txt` – source data packs (Turkish), one pack per phase / group of titles
- `i18n/en/*.txt` – English overlay for every event, role, reason, character and entity
- `site/` – the static site Vercel serves (`index.html`, `graph-core.js`, generated `data/`, `og.jpg` link preview)

## Adding a new film or series

1. Add a new pack in `src/` (or extend an existing one) using the same line format (`P`, `E`, `@`, `&`, `<`, `>`, `?<`, `?>`).
2. Add its English lines in `i18n/en/` and run `npm run check:i18n` until it reports `0`.
3. `npm install` once, then `npm run data` to rebuild `site/data/` (packs, English overlay, layout, groups).
4. Commit and push; Vercel deploys automatically.

Event summaries are written originally. Not affiliated with Marvel.
