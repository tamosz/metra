# Gear and Funding

Consolidated from `gear-assumptions.md` and `gear-and-funding.md`. Used in `data/gear-budget.json`, `data/gear-templates/*.base.json`, `data/gear-templates/*-perfect.json`, and `packages/engine/src/gear-resolver.ts`.

## Universal Assumptions & Shared Budget (`data/gear-budget.json`)
- Full party buffs always modeled as default: MW20, SE, SI, Echo (+4% WATK; +4% of INT+MATK+potion for mages), Booster (implicit -2 speed).
- Potions: physical `140` WATK (Onyx Apple 100 + AT 40); mage `220` MATK (Ssiws Cheese; [DPS charts thread](https://royals.ms/forum/threads/dps-charts.124709/)).
- Base stats: `basePrimary = 999` (lv200 cap), `baseSecondary = 23` (NL override: DEX 25).
- Shared non-weapon gear: `gearPrimary = 295`, `gearSecondary = 168`, `nonWeaponWATK = 86`, `scrollBonus = 35` (7 × 5 WATK 30% dark scrolls).
- Physical build pipeline: `totalWeaponAttack = godlyCleanWATK + scrollBonus + nonWeaponWATK + passiveWATK + shieldWATK`. Class `*.base.json` encodes weapon type/speed, godly clean WATK (+5 over MS max), weapon stat, shield WATK/stats, passive WATK, projectile, and buffs. Mages use `*-perfect.json` overrides.

## Godly & Endgame Weapons
Theoretical max = MS max clean + 5 (godly) + 35 (7× 30% scroll). Sources: [Hero Guide](https://royals.ms/forum/threads/hero-guide.57080/), [Sire's Warrior Guide](https://royals.ms/forum/threads/sires-complete-mapleroyals-warrior-guide.8474/), [DK Guide 2026](https://royals.ms/forum/threads/a-guide-to-dark-knight-2026.230387/), [Paladin Guide](https://royals.ms/forum/threads/comprehensive-paladin-guide-haplopelma.161247/), [Darko's NL Guide 2024](https://royals.ms/forum/threads/darkos-night-lord-guide-2024.227431/), [Comprehensive NL Guide](https://royals.ms/forum/threads/a-comprehensive-night-lord-guide.23303/).

| Weapon | Class | Clean | Godly | Max (+35) | Speed |
|--------|-------|------:|------:|----------:|------:|
| Dragon Claymore | Hero, Paladin | 110 | 115 | 150 | 6 |
| Stonetooth Sword | Hero (ST) | 106 | 111 | 146 | 5 |
| Dragon Battle Axe | Hero (Axe) | 112 | 117 | 152 | 6 |
| Sky Ski | Dark Knight | 99 | 104 | 139 | 6 |
| Dragon Flame | Paladin (BW) | 117 | 122 | 157 | 7 |
| Dragon Purple Claw | Night Lord | 55 | 60 | 95 | 4 |
| Dragon Shiner Bow | Bowmaster | 105 | 110 | 145 | 6 |
| Dragon Shiner Cross | Marksman | 108 | 113 | 148 | 6 |
| Dragonfire Revolver | Corsair | 83 | 88 | 123 | 5 |
| Dragon Slash Claw | Buccaneer | 83 | 88 | 123 | 6 |
| Dragon Kanzir | Shadower | 105 | 110 | 145 | 4 |
| Elemental Wand 5 | Mages | 150 | 155 | 190 MATK | — |

- **2H BW (Dragon Flame):** lv110 HT drop (~107 avg, ~117 perfect, speed 7 → eff. 3 with SI+Booster vs Sword eff. 2, ~1.2b; Morningstar/Golden Smith Hammer/Maple Pyrope Maul inferior). Refs: [163124](https://royals.ms/forum/threads/warrior-2h-weapon-balancing.163124/), [159790](https://royals.ms/forum/threads/sword-vs-bw-an-essay-on-the-futility-of-dps.159790/), [236826](https://royals.ms/forum/threads/s-130-18luk-dragon-kanzir-117-perfect-dragom-flame.236826/).
- **Warrior pricing:** 128 ST ~2b, 130–140 mid, 145–150 endgame. Refs: [124072](https://royals.ms/forum/threads/help-with-choosing-swords.124072/), [205623](https://royals.ms/forum/threads/p-c-on-various-stonetooth-swords.205623/), [228554](https://royals.ms/forum/threads/s-125-dragon-claymore-and-127-dark-neschere.228554/).

## Projectiles ([Update #73.3](https://royals.ms/forum/threads/update-73-3-05-08-2021.194629/), [Nany's BM Guide](https://royals.ms/forum/threads/new-source-nanys-bowmaster-guide-road-to-lord-sniper.121936/))
Soul Arrow preserves arrow WATK so projectile WATK is always active:

| Class | Projectile | WATK |
|-------|------------|-----:|
| Bowmaster | Royal Bow Quiver (VL craft) | 12 |
| Marksman | Royal Crossbow Quiver (VL craft) | 10 |
| Night Lord | Balanced Fury | 30 |
| Corsair | Royal Bullet | 24 |

## Class Notes & Resolved Research (Feb 2026)
- **Hero:** Claymore (speed 6, full STR), ST (speed 5, 120 DEX), Axe (speed 6, lower mult). With SI, all reach speed 2. Stonetooth is standard endgame (Claymore rarer): [116341](https://royals.ms/forum/threads/for-heros-why-is-stonetooth-the-end-game-weapon.116341/), [58556](https://royals.ms/forum/threads/claymore-vs-stonetooth.58556/).
- **Archers:** Bow Expert (+10 WATK) vs Marksman Boost (+15 WATK, Update #65.1). Hurricane fixed 0.12s; Snipe fixed 195,000 (`fixedDamage`).
- **Thieves / Pirates:** NL uses Shadow Partner (1.5×). Shadower uses Dagger + Shield (`shieldWATK`/`shieldStats`) and `["STR", "DEX"]` secondary. Bucc knuckle 4.8×.
- **Axe/BW multipliers (Q4):** 4.4 (1H) / 4.8 (2H) confirmed vanilla GMS v62: [53212](https://royals.ms/forum/threads/the-balancing-of-axes-blunt-weapons-data-included.53212/), [17086](https://royals.ms/forum/threads/damage-range-calculator.17086/).
- **Spear/Polearm (Q5):** Spear 3.0 slash / 5.0 stab; Polearm 5.0 slash / 3.0 stab. Crusher stabs (5.0).
