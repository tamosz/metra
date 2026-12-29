# Knockback Mechanics

Used in `packages/engine/src/knockback.ts` and `data/skills/*.json`.

## Recovery Times & Model Constants
No exact server timings exist (client-driven estimates). Constants: `DEFAULT_KB_RECOVERY = 0.5`, `CHANNEL_WIND_UP = 0.2`, `BOSS_ATTACK_INTERVAL = 1.5`, `BOSS_ACCURACY = 250`.

| Skill Type | Recovery | Notes |
|------------|----------|-------|
| Burst / normal | ~0.5s | Animation + reposition |
| Channeled (Hurricane, Rapid Fire) | ~0.7s | +0.2s restart; Hurricane ~300ms startup, cannot fire airborne ([thread](https://royals.ms/forum/threads/hurricane-should-be-able-to-do-this.241994/)) |
| I-frame (Demolition, Barrage) | 0s | Intangible ([I-frames thread](https://royals.ms/forum/threads/i-frames.158736/)) |

## KB Resistance & Boss Parameters
Sources: [List of Changes](https://royals.ms/forum/threads/comprehensive-list-of-changes-since-the-new-source.183746/), [Class Skill Changes](https://royals.ms/forum/threads/class-skill-changes.196513/), [Power Stance thread](https://royals.ms/forum/threads/make-power-stance-100.175343/), [Common Big Bosses Info](https://royals.ms/forum/threads/common-big-bosses-info-how-much-hp-to-tank.129971/), MapleLegends monster library (v83 ref).

| Class | Defense | Rate |
|-------|---------|------|
| Hero / Dark Knight / Paladin | Power Stance | 90% |
| Buccaneer | Energy Charge stance (Update #50) | 90% |
| Night Lord / Shadower | Shadow Shifter | 30% / 40% |
| Bowmaster / Marksman / Corsair / Mages | None | 0% |

| Boss | Level | Accuracy | Est. Interval |
|------|------:|---------:|---------------|
| Zakum (body) | 140 | 250 | ~1–2s |
| Horntail (heads) | 160 | 250 | ~1.5–2s |
| Auf Haven | 180 | 270 | ~1–2s |

Battleship has no stance and can be destroyed (90s remount CD, not modeled): [112382](https://royals.ms/forum/threads/corsairs-battleship.112382/), [122934](https://royals.ms/forum/threads/a-comprehensive-corsair-guide.122934/).

## Avoidability & Dodge (Pre-BB, Physical Touch)
Sources: iPippy extraction ([MapleLegends 26694](https://forum.maplelegends.com/index.php?threads/maplelegends-avoidability-formula.26694/), [HTP analysis](https://forum.maplelegends.com/index.php?threads/htp-vs-mon-avoidability-analysis.27333/)), confirmed on Royals by jamin ([174715](https://royals.ms/forum/threads/avoidability-question.174715/)).

```
avoid = 0.5 * totalLUK + 0.25 * totalDEX + equipmentAvoid   (totalStat = floor(base * mw) + gear)
dodgeRate = max(0, avoid - max(0, mobLvl - charLvl) / 2) / (4.5 * mobAcc)
```
Clamps: non-thieves `[2%, 80%]`, thieves `[5%, 95%]`.
Unmodeled: magic dodge (`10/9 - acc / (0.9 * avoid)`); possible pirate-specific avoid formulas (Bucc `0.225*STR + 0.25*DEX`, Corsair `0.5*LUK + 0.125*DEX`, needs in-game check).

| Class | Avoid (~30 eq) | Dodge @250 | Burst Loss | Channel Loss |
|-------|---------------:|-----------:|-----------:|-------------:|
| Night Lord (30% shifter) | ~785 | ~70% | ~7% | — |
| Shadower (40% shifter) | ~789 | ~70% | ~6% | — |
| BM / MM | ~385 | ~34% | ~22% | ~31% |
| Corsair | ~382 | ~34% | ~22% | ~22% |
| Warriors (90% stance) | ~80 | ~7% | ~3% | — |
| Buccaneer (i-frame + stance) | ~80 | ~7% | ~0% | — |
| Mages | ~117 | ~10% | ~33% | — |
