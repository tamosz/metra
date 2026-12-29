# metra

DPS calculator and balance simulator for Royals. **Live site:** [tomeblog.com/metra](https://tomeblog.com/metra)

## Features
- Standardized DPS rankings across 15 class/weapon variants
- Composable toggles: SE, Echo, SI, MW, Attack Potion, Bullseye, knockback, multi-target, elements, damage cap
- Inline Edit Mode with ghost bars, rank deltas, URL sharing, and Markdown/BBCode/CSV export
- Gear assumptions breakdown, scaling curve, and LaTeX formula reference
- 6-man party builder with buff attribution, slot swap analysis, and tier list

## Development
Node.js 26+.
```bash
npm install && (cd web && npm install)
npm run simulate                                # baseline rankings
npm run simulate -- --kb --targets 6 --audit    # with KB, AoE, outlier audit
cd web && npm run dev                           # local web app
cd web && npx playwright install chromium       # once, for pre-push E2E
```

Structure: `data/` (game JSON + references), `packages/engine/` (`@metra/engine` pure math), `src/` (CLI, proposals, reports, audit), `web/` (React + Vite SPA on Firebase Hosting).

Tests: `npm test`, `cd web && npm test`, `cd web && npm run test:e2e`.
Local git hooks (auto-enabled on `npm install`): `pre-commit` runs lint, type-checks, unit tests, data validation, and web build; `pre-push` runs Playwright E2E. GitHub Actions only deploys `main` to Firebase Hosting.

## Acknowledgments
Translated from a spreadsheet by Tim, Shiyui, and Geyforlife. Data from the [Skill Library](https://royals.ms/forum/threads/mapleroyals-skill-library.209540/) and [royals.ms forum](https://royals.ms/forum). Thanks to Sylafia, PinaColadaPirate, Donn1e, PandemicP, and Kamuna.

License: [MIT](LICENSE)
