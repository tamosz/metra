# metra

DPS calculator for Royals.

Punch in a class, toggle buffs, and see where things land. Useful for balance discussions or just figuring out what to upgrade next.

**Live site:** [tomeblog.com/metra](https://tomeblog.com/metra)

## What You Can Do

- DPS rankings across 15 class/weapon variants at standardized gear
- Toggle stuff on and off: SE, Echo, SI, MW, Attack Potion, Bullseye, knockback, multi-target, element modifiers, damage cap.
- Edit mode directly on the rankings dashboard with ghost bars, rank deltas, URL sharing, and Markdown/BBCode export.
- CSV export of filtered simulation results.
- Gear assumptions breakdown and physical scaling curve.
- Party builder with shared buff attribution, slot swap analysis, and optimal party tier list.
- Formula reference page with LaTeX rendering.
- Shareable URLs for filters, edits, and party compositions.

## Development

Node.js 18+.

```bash
git clone <repo-url> && cd metra
npm install
cd web && npm install && cd ..

# dps rankings
npm run simulate

# more cli options
npm run simulate -- --kb --targets 6 --audit

# web app
cd web && npm run dev

# git hooks (auto-enabled on npm install; one-time Playwright browser install for pre-push E2E)
npm run setup
cd web && npx playwright install chromium && cd ..
```

### Project Structure

- `data/` - game data as JSON. Skills, gear templates, weapons, attack speeds. One file per class/weapon variant.
- `packages/engine/` - `@metra/engine` pure simulation math and shared gear resolver (browser- and Node-safe).
- `src/proposals/` - apply changes, run simulations, compare before/after.
- `src/report/` - markdown, BBCode, ASCII charts.
- `src/audit/` - outlier detection.
- `web/` - React + Vite SPA hosted on Firebase Hosting, separate package.json.

### Tests & CI

```bash
npm test              # engine
cd web && npm test    # web
cd web && npm run test:e2e
```

Verification runs in local git hooks: `pre-commit` runs lint, type-check, unit tests, data validation, and the web build; `pre-push` runs Playwright E2E tests. GitHub Actions only deploys `main` to Firebase Hosting.

### Stack

TypeScript, Vitest, React + Vite, Playwright. Engine runs via tsx, no build step.

## Acknowledgments

Engine translated from a spreadsheet by Tim, Shiyui, and Geyforlife. Game data from the [Skill Library](https://royals.ms/forum/threads/mapleroyals-skill-library.209540/) and [royals.ms forum](https://royals.ms/forum).

Thanks to Sylafia, PinaColadaPirate, Donn1e, PandemicP, and Kamuna for feedback and corrections.

## License

[MIT](LICENSE)
