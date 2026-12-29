import type { CharacterBuild } from '@metra/engine';

// Frozen CharacterBuild fixtures decoupling unit tests from live gear JSON edits.
const s = (STR: number, DEX: number, INT: number, LUK: number) => ({ STR, DEX, INT, LUK });
const b = (
  className: string,
  baseStats: CharacterBuild['baseStats'],
  gearStats: CharacterBuild['gearStats'],
  totalWeaponAttack: number,
  weaponType: string,
  weaponSpeed: number,
  attackPotion: number,
  extra?: Partial<CharacterBuild>,
): CharacterBuild => ({
  className, baseStats, gearStats, totalWeaponAttack, weaponType, weaponSpeed, attackPotion,
  projectile: 0, echoActive: true, mwLevel: 20, speedInfusion: true, sharpEyes: true, ...extra,
});

const W_HI = s(999, 23, 4, 4), W_LO = s(700, 22, 4, 4), WG_HI = s(175, 102, 0, 0), WG_LO = s(95, 77, 0, 0);
const A_HI = s(4, 999, 4, 4), A_LO = s(4, 700, 4, 4), AG_HI = s(79, 177, 0, 0), AG_LO = s(59, 95, 0, 0);
const M_HI = s(4, 4, 999, 23), M_LO = s(4, 4, 700, 23), MG_HI = s(0, 0, 250, 0), MG_LO = s(0, 0, 135, 0);

export const TEST_BUILDS: Record<string, CharacterBuild> = {
  'hero-high': b('Hero', W_HI, WG_HI, 198, '2H Sword', 5, 100),
  'hero-low': b('Hero', W_LO, WG_LO, 163, '2H Sword', 5, 60),
  'hero-axe-high': b('Hero (Axe)', W_HI, WG_HI, 208, '2H Axe', 6, 100),
  'hero-axe-low': b('Hero (Axe)', W_LO, WG_LO, 163, '2H Axe', 6, 60),
  'dark-knight-high': b('Dark Knight', W_HI, WG_HI, 192, 'Spear', 6, 100),
  'dark-knight-low': b('Dark Knight', W_LO, WG_LO, 160, 'Spear', 6, 60),
  'paladin-high': b('Paladin', W_HI, WG_HI, 198, '2H Sword', 6, 100),
  'paladin-low': b('Paladin', W_LO, WG_LO, 163, '2H Sword', 6, 60),
  'paladin-bw-high': b('Paladin (BW)', W_HI, WG_HI, 214, '2H BW', 7, 100),
  'night-lord-high': b('Night Lord', s(4, 25, 4, 999), s(0, 125, 0, 100), 149, 'Claw', 4, 100, { projectile: 30, shadowPartner: true }),
  'night-lord-low': b('Night Lord', s(4, 25, 4, 700), s(0, 77, 0, 53), 111, 'Claw', 4, 60, { projectile: 27, shadowPartner: true }),
  'shadower-high': b('Shadower', s(4, 14, 4, 933), s(83, 128, 0, 140), 238, 'Dagger', 4, 100, { shadowPartner: false }),
  'shadower-low': b('Shadower', s(26, 46, 4, 765), s(55, 100, 0, 87), 189, 'Dagger', 4, 60, { shadowPartner: false }),
  'marksman-high': b('Marksman', A_HI, AG_HI, 203, 'Crossbow', 6, 100, { projectile: 10 }),
  'marksman-low': b('Marksman', A_LO, AG_LO, 153, 'Crossbow', 6, 60, { projectile: 10 }),
  'archmage-il-high': b('Archmage I/L', M_HI, MG_HI, 145, 'Staff', 6, 220, { speedInfusion: false }),
  'archmage-il-low': b('Archmage I/L', M_LO, MG_LO, 100, 'Staff', 6, 45, { speedInfusion: false }),
  'archmage-fp-high': b('Archmage F/P', M_HI, MG_HI, 145, 'Staff', 6, 220, { speedInfusion: false }),
  'archmage-fp-low': b('Archmage F/P', M_LO, MG_LO, 100, 'Staff', 6, 45, { speedInfusion: false }),
  'bishop-high': b('Bishop', M_HI, MG_HI, 145, 'Staff', 6, 220, { speedInfusion: false }),
  'bishop-low': b('Bishop', M_LO, MG_LO, 100, 'Staff', 6, 45, { speedInfusion: false }),
  'bowmaster-high': b('Bowmaster', A_HI, AG_HI, 198, 'Bow', 6, 100, { projectile: 10 }),
  'bowmaster-low': b('Bowmaster', A_LO, AG_LO, 148, 'Bow', 6, 60, { projectile: 10 }),
  'sair-high': b('Corsair', A_HI, s(72, 184, 0, 0), 172, 'Gun', 5, 100, { projectile: 20, shadowPartner: false }),
  'sair-low': b('Corsair', A_LO, s(68, 99, 0, 0), 140, 'Gun', 5, 60, { projectile: 20, shadowPartner: false }),
  'bucc-high': b('Buccaneer', W_HI, s(152, 116, 0, 0), 176, 'Knuckle', 6, 100, { shadowPartner: false }),
  'bucc-low': b('Buccaneer', W_LO, s(96, 77, 0, 0), 137, 'Knuckle', 6, 60, { shadowPartner: false }),
};
