import type { CharacterBuild, MWData, StatName } from './types.js';
import { computeAvoidability } from './knockback.js';

export interface ClassBase {
  className: string;
  category: 'physical' | 'mage';
  primaryStat: StatName;
  secondaryStat: StatName | StatName[];
  weaponType: string;
  weaponSpeed: number;
  godlyCleanWATK: number;
  weaponStat: number;
  shieldWATK?: number;
  shieldStats?: Partial<Record<StatName, number>>;
  passiveWATK?: number;
  projectile: number;
  echoActive?: boolean;
  mwLevel?: number;
  speedInfusion?: boolean;
  sharpEyes?: boolean;
  shadowPartner?: boolean;
  baseSecondaryOverride?: number;
  equipmentAvoid?: number;
}

export interface GearBudget {
  gearPrimary: number;
  gearSecondary: number;
  nonWeaponWATK: number;
  scrollBonus: number;
  basePrimary: number;
  baseSecondary: number;
  attackPotion: number;
}

export type GearBreakdown = Record<string, Record<string, number>>;

const ALL_STATS: readonly StatName[] = ['STR', 'DEX', 'INT', 'LUK'];
const ATTACK_KEYS = ['WATK', 'MATK'] as const;

export function computeGearTotals(
  gearBreakdown: GearBreakdown,
): { gearStats: Record<StatName, number>; totalWeaponAttack: number } {
  const gearStats: Record<StatName, number> = { STR: 0, DEX: 0, INT: 0, LUK: 0 };
  let totalWeaponAttack = 0;

  for (const [slot, values] of Object.entries(gearBreakdown)) {
    if (slot === 'comment') continue;
    for (const stat of ALL_STATS) {
      gearStats[stat] += values[stat] ?? 0;
    }
    for (const key of ATTACK_KEYS) {
      totalWeaponAttack += values[key] ?? 0;
    }
  }

  return { gearStats, totalWeaponAttack };
}

export function scaleBudget(budget: GearBudget, fraction: number): GearBudget {
  return {
    gearPrimary: Math.round(budget.gearPrimary * fraction),
    gearSecondary: Math.round(budget.gearSecondary * fraction),
    nonWeaponWATK: Math.round(budget.nonWeaponWATK * fraction),
    scrollBonus: Math.round(budget.scrollBonus * fraction),
    basePrimary: Math.round(budget.basePrimary * fraction),
    baseSecondary: Math.round(budget.baseSecondary * fraction),
    attackPotion: Math.round(budget.attackPotion * fraction),
  };
}

export function computeBuildFromBudget(
  base: ClassBase,
  budget: GearBudget,
  mwData: MWData,
): CharacterBuild {
  const totalWeaponAttack =
    base.godlyCleanWATK +
    budget.scrollBonus +
    budget.nonWeaponWATK +
    (base.passiveWATK ?? 0) +
    (base.shieldWATK ?? 0);

  const primary = base.primaryStat;
  const secondaryArr = Array.isArray(base.secondaryStat)
    ? base.secondaryStat
    : [base.secondaryStat];

  // Gear stats: primary gets gearPrimary + weaponStat, each secondary gets gearSecondary
  const gearStats: Record<StatName, number> = { STR: 0, DEX: 0, INT: 0, LUK: 0 };
  gearStats[primary] = budget.gearPrimary + base.weaponStat;
  for (const sec of secondaryArr) {
    gearStats[sec] += budget.gearSecondary;
  }

  // Add shield stats
  if (base.shieldStats) {
    for (const stat of ALL_STATS) {
      gearStats[stat] += base.shieldStats[stat] ?? 0;
    }
  }

  // Base stats: each secondary gets baseSecondary (or per-class override),
  // primary gets basePrimary (assigned last so it wins if overlap)
  const baseStats: Record<StatName, number> = { STR: 4, DEX: 4, INT: 4, LUK: 4 };
  for (const sec of secondaryArr) {
    baseStats[sec] = base.baseSecondaryOverride ?? budget.baseSecondary;
  }
  baseStats[primary] = budget.basePrimary;

  const mwLevel = base.mwLevel ?? 20;
  const equipmentAvoid = base.equipmentAvoid ?? 0;

  const build: CharacterBuild = {
    className: base.className,
    baseStats,
    gearStats,
    totalWeaponAttack,
    weaponType: base.weaponType,
    weaponSpeed: base.weaponSpeed,
    attackPotion: budget.attackPotion,
    projectile: base.projectile,
    echoActive: base.echoActive ?? true,
    mwLevel,
    speedInfusion: base.speedInfusion ?? true,
    sharpEyes: base.sharpEyes ?? true,
    shadowPartner: base.shadowPartner,
    equipmentAvoid,
    avoidability: 0,
  };

  build.avoidability = computeAvoidability(build, mwData, equipmentAvoid);

  return build;
}

export function computeBuildAtPowerLevel(
  base: ClassBase,
  budget: GearBudget,
  mwData: MWData,
  fraction: number,
): CharacterBuild {
  const scaledBase: ClassBase = {
    ...base,
    godlyCleanWATK: Math.round(base.godlyCleanWATK * fraction),
    weaponStat: Math.round(base.weaponStat * fraction),
    projectile: Math.round(base.projectile * fraction),
    passiveWATK: base.passiveWATK ? Math.round(base.passiveWATK * fraction) : undefined,
    shieldWATK: base.shieldWATK ? Math.round(base.shieldWATK * fraction) : undefined,
    shieldStats: base.shieldStats
      ? (Object.fromEntries(
          Object.entries(base.shieldStats).map(([k, v]) => [k, Math.round((v ?? 0) * fraction)]),
        ) as Partial<Record<StatName, number>>)
      : undefined,
    baseSecondaryOverride:
      base.baseSecondaryOverride != null
        ? Math.round(base.baseSecondaryOverride * fraction)
        : undefined,
  };
  return computeBuildFromBudget(scaledBase, scaleBudget(budget, fraction), mwData);
}

export function resolveMageBuild(
  base: ClassBase,
  rawTemplate: Record<string, unknown>,
  sharedBreakdown: GearBreakdown | undefined,
  mwData: MWData,
): CharacterBuild {
  const templateBreakdown = rawTemplate.gearBreakdown as GearBreakdown | undefined;
  const mergedBreakdown = sharedBreakdown
    ? { ...sharedBreakdown, ...templateBreakdown }
    : templateBreakdown;
  const computed = mergedBreakdown ? computeGearTotals(mergedBreakdown) : undefined;
  const equipmentAvoid = base.equipmentAvoid ?? 0;

  const build: CharacterBuild = {
    className: base.className,
    baseStats: rawTemplate.baseStats as CharacterBuild['baseStats'],
    gearStats: computed?.gearStats ?? (rawTemplate.gearStats as CharacterBuild['gearStats']),
    totalWeaponAttack:
      computed?.totalWeaponAttack ?? (rawTemplate.totalWeaponAttack as number),
    weaponType: (rawTemplate.weaponType as string | undefined) ?? base.weaponType,
    weaponSpeed: (rawTemplate.weaponSpeed as number | undefined) ?? base.weaponSpeed,
    attackPotion: rawTemplate.attackPotion as number,
    projectile: (rawTemplate.projectile as number | undefined) ?? base.projectile,
    echoActive: (rawTemplate.echoActive as boolean | undefined) ?? base.echoActive ?? true,
    mwLevel: (rawTemplate.mwLevel as number | undefined) ?? base.mwLevel ?? 20,
    speedInfusion:
      (rawTemplate.speedInfusion as boolean | undefined) ?? base.speedInfusion ?? true,
    sharpEyes: (rawTemplate.sharpEyes as boolean | undefined) ?? base.sharpEyes ?? true,
    shadowPartner: (rawTemplate.shadowPartner as boolean | undefined) ?? base.shadowPartner,
    equipmentAvoid,
    avoidability: 0,
  };

  build.avoidability = computeAvoidability(build, mwData, equipmentAvoid);

  return build;
}
