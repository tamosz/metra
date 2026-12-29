# MapleRoyals Skill Library — Max Level Reference

**Source:** [MapleRoyals Skill Library](https://royals.ms/forum/threads/mapleroyals-skill-library.209540/) (nut, game-file extraction, 2026-03-07). Used in `data/skills/*.json`. Raw values — check `balance-changes.md` for Royals overrides.

| Skill | Job | Dmg% | Hits | Tgt | Notes |
|-------|-----|-----:|-----:|----:|-------|
| Brandish | Hero (4th) | 260 | 2 | 3 | |
| Spear / PA Crusher | DK (3rd) | 170 | 3 | 3 | Boosted by Berserk (210% <50% HP) |
| Blast | Paladin (4th) | 580 | 1 | 1 | Holy/Divine Charge 140% (300s); F/I/L 130% (200s) |
| Triple Throw | NL (4th) | 150 | 3 | 1 | Crit Throw 50%/200%, SP 50%, Shifter 30% |
| Boomerang Step | Shad (4th) | 600 | 2 | 4 | Fixed from 6 targets |
| Assassinate | Shad (4th) | 950 | 3* | 1 | *4th dash hit conditional |
| Savage Blow / BoT | Bandit/CB | 80 / 250 | 6 / 1 | 1 / 6 | TODO: BStep + BoT combo (need cycle time) |
| Hurricane / Strafe (BM) | BM/Ranger | 100 | 1 / 4 | 1 | Hurricane fixed 0.12s; Crit Shot 40%/200% |
| Arrow Bomb | Hunter (2nd) | 130 | 1 | 6 | 60% stun, `scaleOnBase` crit |
| Strafe (MM) / Snipe | Sniper/MM | 125 / fixed | 4 / 1 | 1 | Snipe 195k, 4s CD; MM Boost +15 WATK, 100% mast. |
| Piercing Arrow | MM (4th) | 850 max | 1 | 6 | Scales per pierce |
| BS Cannon / Rapid Fire | Corsair (4th) | 380 / 200 | 4 / 1 | 1 | Bullseye 1.2× (580% base) |
| Demolition / Barrage | Bucc (4th) | 500 / 330 | 8 / 6 | 1 | Demo req. ST; Barrage 5th/6th 2×/4× from sheet |
| Dragon Strike / Snatch | Bucc (4th) | 900 / 600 | 1 | 6 | Snatch req. ST |
| Chain Lightning / Blizzard | I/L (4th) | 210 / 570 (600) | 1 | 6 / 15 | Elem Amp 1.4×, mastery 60% |
| Paralyze / Meteor | F/P (4th) | 240 / 570 (620) | 1 | 1 / 15 | Elem Amp 1.4×, mastery 60% |
| Angel Ray / Genesis | Bishop (4th) | 240 / 670 | 1 | 1 / 15 | Mastery 60% |

## Discrepancies Resolved
- **BStep `maxTargets`:** library + 3 guides confirm **4** (fixed from 6).
- **Assassinate `hitCount`:** library mentions 4th conditional dash hit; all guides confirm **3** hits (`950% × 3 = 2850%`).
- **Hero Combo Attack:** tooltip implies 2.5× (220% + 30%); in-game testing & staff confirm **~1.9×** ([thread 93972](https://royals.ms/forum/threads/combo-attack-damage-boost-seems-wrong.93972/)).
- **Barrage per-hit:** library lists flat 330% × 6; 5th 2× / 6th 4× comes from spreadsheet only.
