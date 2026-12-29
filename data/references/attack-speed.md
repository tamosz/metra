# Attack Speed

Sources: spreadsheet "Attack Speed" & dmg sheets (C14, C36–C42), [Damage Range Calculator](https://royals.ms/forum/threads/damage-range-calculator.17086/), [Changes List](https://royals.ms/forum/threads/comprehensive-list-of-changes-since-the-new-source.183746/) (accessed 2026-02). Used in `data/attack-speed.json`, `packages/engine/src/attack-speed.ts`, `data/gear-templates/*.base.json`.

## Effective Speed = `max(2, base - booster(2) - SI(2))`
| Base | Booster | Booster + SI | Weapons |
|------|--------:|-------------:|---------|
| 8 (Slow) | 6 | 4 | — |
| 7 | 5 | 3 | Dragon Flame (Paladin BW) |
| 6 (Normal) | 4 | 2 (cap) | Claymore, 2H Axe, Spear (Sky Ski), Bow, Crossbow, Knuckle |
| 5 (Fast) | 3 | 2 (cap) | Stonetooth Sword, Gun |
| 4 (Fast) | 2 (cap) | 2 (cap) | Claw, Dagger |

- **Stonetooth vs Claymore:** ST (speed 5) beats speed-6 swords unbuffed (0.69s vs 0.75s, +8.7% DPS); with SI both cap at speed 2. Refs: [116341](https://royals.ms/forum/threads/for-heros-why-is-stonetooth-the-end-game-weapon.116341/), [58556](https://royals.ms/forum/threads/claymore-vs-stonetooth.58556/).
- **2H Axes:** no speed-5 2H Axe exists in v62.

## Attack Times (seconds)
- **Speed 2:** Brandish `0.63`, Blast `0.63`, Crusher `0.81`, Triple Throw `0.60`, Strafe/Snipe `0.60`, BS Cannon `0.60`, Savage Blow `0.60`, Assassinate `1.62`.
- **Fixed-time (ignore weapon speed):** Hurricane `0.12`, Rapid Fire `0.12`, Demolition `2.34`, Barrage+Demo `4.04`, BStep+Assassinate `2.31` (0.69+1.62), Chain Lightning `0.69`, Blizzard `3.06`, Angel Ray `0.81`, Genesis `2.70`.
- **Snipe rotation:** `5.00s` effective CD (4s skill CD + ~1s server tick rounding); fits 7 Strafes + 1 Snipe at speed 2.
