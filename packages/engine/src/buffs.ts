import type { CharacterBuild, ClassSkillData, MWData } from './types.js';

const ECHO_MULTIPLIER = 0.04;

export function applyMW(baseStat: number, mwData: MWData, mwLevel: number): number {
  return Math.floor(baseStat * getMWMultiplier(mwData, mwLevel));
}

export function getMWMultiplier(mwData: MWData, level: number): number {
  const entry = mwData.find((e) => e.level === level);
  if (!entry) throw new Error(`MW level ${level} not found`);
  return entry.multiplier;
}

export function calculateEcho(totalWeaponAttack: number, attackPotion: number, projectile: number): number {
  return Math.floor((totalWeaponAttack + attackPotion + projectile) * ECHO_MULTIPLIER);
}

export function calculateTotalAttack(build: CharacterBuild): number {
  const echo = build.echoActive
    ? calculateEcho(build.totalWeaponAttack, build.attackPotion, build.projectile)
    : 0;
  return build.totalWeaponAttack + build.attackPotion + build.projectile + echo;
}

export function calculateMageEcho(totalInt: number, totalMagicAttack: number, attackPotion: number): number {
  return Math.floor((totalInt + totalMagicAttack + attackPotion) * ECHO_MULTIPLIER);
}

export function calculateTotalStats(
  build: CharacterBuild,
  classData: ClassSkillData,
  mwData: MWData,
): { primary: number; secondary: number } {
  const mwMultiplier = getMWMultiplier(mwData, build.mwLevel);
  const primaryKey = classData.primaryStat;
  const secondaryKeys = Array.isArray(classData.secondaryStat)
    ? classData.secondaryStat
    : [classData.secondaryStat];
  const secondary = secondaryKeys.reduce(
    (sum, key) => sum + build.gearStats[key] + Math.floor(build.baseStats[key] * mwMultiplier),
    0,
  );
  return {
    primary: build.gearStats[primaryKey] + Math.floor(build.baseStats[primaryKey] * mwMultiplier),
    secondary,
  };
}
