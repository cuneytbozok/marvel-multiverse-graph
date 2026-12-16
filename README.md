# Marvel multiverse graph

Interactive, graphify-style knowledge graph of Marvel films and series: events, characters, titles, universes, and the cause-and-effect links between events. Turkish and English (TR/EN toggle, or `#en` / `#tr` in the URL).

## Structure

- `src/*.txt` – source data packs (Turkish), one pack per phase / group of titles
- `i18n/en/*.txt` – English overlay for every event, role, reason, character and entity
- `site/` – the static site Vercel serves (`index.html`, `graph-core.js`, generated `data/`)

## Adding a new film or series

1. Add a new pack in `src/` (or extend an existing one) using the same line format (`P`, `E`, `@`, `&`, `<`, `>`, `?<`, `?>`).
2. Add its English lines in `i18n/en/` and run `npm run check:i18n` until it reports `0`.
3. `npm install` once, then `npm run data` to rebuild `site/data/` (packs, English overlay, layout, communities).
4. Commit and push; Vercel deploys automatically.

Event summaries are written originally. Not affiliated with Marvel.
