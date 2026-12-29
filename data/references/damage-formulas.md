# Damage Formulas

Primary sources: [MapleRoyals Skill Library](https://royals.ms/forum/threads/mapleroyals-skill-library.209540/) (nut, game-file extraction, 2026-03-07), [Damage Range Calculator](https://royals.ms/forum/threads/damage-range-calculator.17086/) (2026-02-01), source spreadsheet. Used in `packages/engine/src/{damage,dps}.ts`, `data/weapons.json`.

## Base Damage Range
- **Standard physical** (E18/E19; `secondaryStat` may be an array, e.g., Shadower `["STR", "DEX"]`):
  - `Max = floor((primary * weapMult + secondary) * totalAttack / 100)`
  - `Min = floor((primary * weapMult * 0.9 * mastery + secondary) * totalAttack / 100)`
- **Throwing Star** (Night Lord, F18/F19; flat LUK scaling):
  - `Max = floor(5.0 * LUK * totalAttack / 100)` / `Min = floor(2.5 * LUK * totalAttack / 100)`
- **Magic** (Archmage/Bishop, B5/B6; `TMA = min(1999, INT + MATK + potion + mageEcho)`, `mageEcho = floor((INT + MATK + potion) * 0.04)`, raw skill multipliers, mastery `0.6`):
  - `Max = floor(((TMA^2 / 1000 + TMA) / 30 + INT / 200) * spellAmp * weaponAmp)`
  - `Min = floor(((TMA^2 / 1000 + TMA * 0.6 * 0.9) / 30 + INT / 200) * spellAmp * weaponAmp)`
  - Archmage I/L & F/P: `spellAmp = 1.4`, `weaponAmp = 1.25`; Bishop: `1.0`, `1.0`.

## Weapon Multipliers
Confirmed GMS v62 values ([Axe/BW thread](https://royals.ms/forum/threads/did-mapleroyals-balance-the-damage-between-axe-blunt-weapon-and-sword%EF%BC%9F.125863/)):

| Weapon | Slash | Stab | Notes |
|--------|-------|------|-------|
| 1H / 2H Sword | 4.0 / 4.6 | 4.0 / 4.6 | Hero, Paladin |
| 1H / 2H Axe | 4.4 / 4.8 | 3.2 / 3.4 | Hero (Axe) |
| 1H / 2H BW | 4.4 / 4.8 | 3.2 / 3.4 | Paladin BW |
| Spear / Polearm | 3.0 / 5.0 | 5.0 / 3.0 | DK Crusher stabs (5.0) |
| Bow / Crossbow / Gun / Dagger | 3.4 / 3.6 / 3.6 / 3.6 | same | BM, MM, Corsair, Shadower |
| Knuckle | 4.8 | 4.8 | Buccaneer |

- **BW Blast** (`attackRatio: { slash: 0.6, stab: 0.4 }`, eff. `4.24`): [Paladin Blast Damage](https://royals.ms/forum/threads/paladin-blast-damage.205523/) (2026-02-01).
- **Brandish** (`attackRatio: { slash: 0.5, stab: 0.5 }`, axe eff. `4.1`): [Hero's Damage Stability](https://royals.ms/forum/threads/heros-damage-stability.200652/), [Warrior 2H Weapon Balancing](https://royals.ms/forum/threads/warrior-2h-weapon-balancing.163124/), [MapleMaths](https://royals.ms/forum/threads/maplemaths-calculating-x-stats-y-w-atk.210953/) (2026-03-02).

## Crit & Damage Cap
- Physical classes use `addBeforeMultiply`: `critDmg% = (basePower + builtInBonus + seBonus) * multiplier`; `seBonus = 140`, `seRate = 0.15` (total rate capped at 1.0). Built-in crit: NL TT 50% (+100), BM/MM Critical Shot 40% (+100).
- Resolved (2026-03-04): spreadsheet used `addAfterMultiply` for Paladin (`D28*1.4+140`); corrected to `(580+140)*1.4 = 1008`.
- **Assassinate crit (not modeled):** community reports a v62 bug where SE crits use stale 250% instead of 950% ("SE was 95.6% speed of no SE"): [143423](https://royals.ms/forum/threads/assassinate-and-criticals.143423/), [236808](https://royals.ms/forum/threads/how-to-maximize-shadowers-single-target-dps.236808/), [180132](https://royals.ms/forum/threads/assassinate-and-sharp-eye.180132/) (2026-03-03).
- **Per-line cap:** 199,999. `rangeCap = 199999 / (skillDmgMult * elementMod)`, `rangeCapCrit = 199999 / (critDmgMult * elementMod)`. `calculateAdjustedRange` integrates the truncated uniform distribution `[min, max]`. Element modifiers are applied before cap evaluation in `dps.ts`.
