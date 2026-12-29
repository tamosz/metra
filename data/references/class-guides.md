# Class Guides

Verified per-class values from royals.ms community guides and source spreadsheet (accessed 2026-02–2026-03). Used in `data/skills/*.json` and `data/gear-templates/*.base.json`.

| Class | Mastery | Stat | Main Skill Notes |
|-------|--------:|------|------------------|
| Hero | 0.6 | STR/DEX | Brandish 260% × 1.9 (in-game; tooltip 2.5×), 2 hits, `addBeforeMultiply` |
| Hero (Axe) | 0.6 | STR/DEX | Same skills, 2H Axe (4.8×, all speed 6; matches Sword with SI, slower unbuffed) |
| Dark Knight | 0.8 | STR/DEX | Spear Crusher 170% × 2.1 (Berserk, Update #68), 3 hits, stab 5.0×; Fury omitted (unsourced speed) |
| Paladin | 0.6 | STR/DEX | Blast 580%, Holy 1.4× / F·I·L 1.3×; BW 3:2 swing/stab (4.24×); `addBeforeMultiply` |
| Night Lord | — | LUK | Triple Throw 150% × 3, 50% crit (+100), throwing star formula, SP 1.5×, claw speed 4 |
| Bowmaster | 0.9 | DEX/STR | Hurricane 100% (0.12s fixed), Strafe 125% × 4, Crit Shot 40% (+100), Bow Expert +10 WATK, 3.4× |
| Marksman | 1.0 | DEX/STR | Snipe 195k fixed (~5s CD), Strafe 125% × 4 (7 per 5s cycle at spd 2), MM Boost +15 WATK & 100% mastery, 3.6× |
| Corsair | 0.6 | DEX/STR | BS Cannon 380% × 1.2 × 4 (0.60s), Rapid Fire 200% × 1.2 (0.12s fixed), Gun 3.6× |
| Buccaneer | 0.6 | STR/DEX | Demo 500% × 8 (2.34s), Barrage 330% × 6 (1/1/1/1/2/4×), combo 4.04s, Knuckle 4.8× |
| Shadower | — | LUK/STR+DEX | BStep 600% × 2 + Assassinate 950% × 3 (2.31s = 0.69+1.62), Savage Blow 80% × 6, Dagger 3.6× |
| Archmage I/L | 0.6 | INT/LUK | Chain Lightning 210% (0.69s), Blizzard 570% spreadsheet / 600% Royals (3.06s), spell 1.4×, weap 1.25× |
| Bishop | 0.6 | INT/LUK | Angel Ray 240% (0.81s), Genesis 670% (2.7s), no amps (1.0×/1.0×) |

**Notes:**
- Shadower Assassinate v62 SE crit bug (stale 250% crit value) is unmodeled — see `damage-formulas.md`.
- Guide weapon budget snapshots: DK 127 Sky Ski ~2b, Paladin 130 2H Sword mid-range, NL 76 RC + Hwabi (91 RC + BF perfect in older guide).

**Sources:** [Hero](https://royals.ms/forum/threads/hero-guide.57080/), [Sire's Warrior](https://royals.ms/forum/threads/sires-complete-mapleroyals-warrior-guide.8474/), [Axe/BW](https://royals.ms/forum/threads/the-balancing-of-axes-blunt-weapons-data-included.53212/), [2H Balancing](https://royals.ms/forum/threads/warrior-2h-weapon-balancing.163124/), [DK 2026](https://royals.ms/forum/threads/a-guide-to-dark-knight-2026.230387/), [Paladin](https://royals.ms/forum/threads/comprehensive-paladin-guide-haplopelma.161247/), [Darko's NL 2024](https://royals.ms/forum/threads/darkos-night-lord-guide-2024.227431/), [NL Comprehensive](https://royals.ms/forum/threads/a-comprehensive-night-lord-guide.23303/), [Changes List](https://royals.ms/forum/threads/comprehensive-list-of-changes-since-the-new-source.183746/), [Assassinate/Crit](https://royals.ms/forum/threads/assassinate-and-criticals.143423/), [Shadower ST DPS](https://royals.ms/forum/threads/how-to-maximize-shadowers-single-target-dps.236808/), [Assassinate/SE](https://royals.ms/forum/threads/assassinate-and-sharp-eye.180132/).
