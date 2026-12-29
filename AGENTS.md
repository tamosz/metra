# Royals Balance Simulator

## Git Workflow
- Always work on a branch and raise a PR — never push directly to `main`.
- Delete temporary design specs/plans under `docs/` before merging.
- Local git hooks (auto-enabled by `npm install` via `prepare`) handle all verification:
  - `pre-commit`: lint, engine type-check, root + web unit tests, `validate-data`, web type-check + build.
  - `pre-push`: Playwright E2E (one-time setup: `cd web && npx playwright install chromium`).
  - GitHub Actions runs deploy-only (`deploy.yml`) on pushes to `main`.

## Commands
```bash
npm test                                    # root unit tests (vitest)
npm run simulate                            # baseline DPS rankings
npm run simulate -- --targets 6 --kb --audit
npm run simulate -- path/to/proposal.json   # before/after comparison
npm run dump-sheet                          # extract formulas/values from source-sheet.xlsx
npm run validate-data                       # validate JSON data integrity
cd web && npm run dev                       # web dev server
cd web && npm test                          # web unit tests
cd web && npm run test:e2e                  # Playwright E2E
```

## Architecture
Five layers (engine and CLI are framework-free; only `web/` uses React):
1. **Data (`data/`)** — `skills/*.json` (15 class/weapon variants), `gear-budget.json`, `gear-templates/` (`*.base.json` + mage `*-perfect.json`), `weapons.json`, `attack-speed.json`, `mw.json`, `source-sheet.xlsx` (read-only), and `references/` (extracted forum knowledge).
2. **Engine (`packages/engine/src/`, `@metra/engine`)** — pure functions: `types.ts`, `damage.ts`, `buffs.ts`, `attack-speed.ts`, `dps.ts`, `evaluate.ts`, `gear-resolver.ts`, `knockback.ts`, `marginal.ts`, `party.ts`, `party-optimization.ts`, `party-presets.ts`, `index.ts`. Supports `comboGroup`, `mixedRotations`, `maxTargets`, `bounceDecay`, `elementVariantGroup`, `knockbackRecovery`, `headline`/`hidden`, `fixedDamage`, `bullseye`, and cap-aware `elementModifier`.
3. **Proposals (`src/proposals/`)** — `apply.ts`, `simulate.ts`, `compare.ts`, `validate.ts`, `types.ts`. Targets use `className.skill-slug` (`field`, optional `from`, `to`).
4. **Reports & Audit (`src/report/`, `src/audit/`, `src/cli.ts`)** — Markdown, BBCode, ASCII charts, and >1.5σ outlier detection (`--audit`).
5. **Web (`web/src/`)** — thin React + Vite SPA deployed to Firebase Hosting (`base: '/'`). Lazy-loaded pages: Rankings (`Dashboard`), Gear (`GearPage`), Formulas (`FormulasPage` with KaTeX), Party (`PartyBuilder`). Permalinks: `#f=`, `#p=`, `#party=`.

## Sources of Truth & Domain Rules
Check `data/references/` **before** web-searching royals.ms. When adding forum data, record source URL, access date, and related data files in the relevant `data/references/*.md` file.
1. [MapleRoyals Skill Library](https://royals.ms/forum/threads/mapleroyals-skill-library.209540/) (`data/references/skill-library.md`) — raw game-file skill values.
2. royals.ms forum — Royals-specific balance changes and verified formulas.
3. `data/source-sheet.xlsx` — extract both formula string and computed value when translating; flag hidden assumptions.
4. In-game verification — ultimate authority.

Key mechanics: 3 damage formulas (`standard`, `throwingStar`, `magic`); 3 `seCritFormula` variants (`addBeforeMultiply`, `multiplicative`, `scaleOnBase`); `secondaryStat` may be an array (Shadower `["STR", "DEX"]`). One perfect-tier build per class with full party buffs (MW20, SE, SI, Echo, Booster); see `data/references/gear-and-funding.md`.

## Conventions
- Descriptive names (`weaponAttack`, not `wa`; `damagePercent`, not `dmg`).
- Cite sources in JSON `"source"` fields.
- Co-located tests (`damage.ts` → `damage.test.ts`).
- Keep functions small and testable in isolation.
- Gear templates: `{class}.base.json` (physical) and `{class}-perfect.json` (mage overrides). CLI auto-discovers classes from `data/skills/` and `data/gear-templates/`.
- Skill slugs: lowercase, strip `(),/`, spaces to `-`, collapse `-`, trim edges.

## What NOT To Do
- Don't over-engineer (no ORMs, DBs, or microservices).
- Don't put engine logic in React components.
- Don't guess at game mechanics — ask or leave a TODO.
- Don't abstract prematurely — generalize when a second class needs it.
- Don't add a new `docs/` archive or leave plans in-repo after merge.
