import type { CharacterBuild, MWData, SkillEntry } from './types.js';
import { getMWMultiplier } from './buffs.js';

export const DEFAULT_KB_RECOVERY = 0.5;
export const CHANNEL_WIND_UP = 0.2;
const CHANNEL_ATTACK_TIME = 0.12;

export function calculateDodgeChance(
  avoidability: number,
  bossAccuracy: number,
  options?: { minDodge?: number; maxDodge?: number; levelDifference?: number },
): number {
  const { minDodge = 0.02, maxDodge = 0.80, levelDifference = 0 } = options ?? {};
  const effectiveAvoid = Math.max(0, avoidability - Math.max(0, levelDifference) / 2);
  const dodgeRate = bossAccuracy > 0 ? effectiveAvoid / (4.5 * bossAccuracy) : maxDodge;
  return Math.max(minDodge, Math.min(dodgeRate, maxDodge));
}

export function calculateKnockbackProbability(
  dodgeChance: number,
  stanceRate: number,
  shadowShifterRate: number,
): number {
  return (1 - dodgeChance) * (1 - stanceRate) * (1 - shadowShifterRate);
}

export function calculateKnockbackUptime(
  kbProbability: number,
  bossAttackInterval: number,
  recoveryTime: number,
): number {
  if (bossAttackInterval <= 0) throw new Error('bossAttackInterval must be positive');
  return Math.max(0.1, 1 - (kbProbability / bossAttackInterval) * recoveryTime);
}

export function computeAvoidability(
  build: CharacterBuild,
  mwData: MWData,
  equipmentAvoid: number = 0,
): number {
  const mwMult = getMWMultiplier(mwData, build.mwLevel);
  const totalLUK = Math.floor(build.baseStats.LUK * mwMult) + build.gearStats.LUK;
  const totalDEX = Math.floor(build.baseStats.DEX * mwMult) + build.gearStats.DEX;
  return Math.floor(0.5 * totalLUK + 0.25 * totalDEX + equipmentAvoid);
}

export function getKnockbackRecovery(skill: SkillEntry, attackTime: number): number {
  if (skill.knockbackRecovery != null) return skill.knockbackRecovery;
  if (attackTime === CHANNEL_ATTACK_TIME) return DEFAULT_KB_RECOVERY + CHANNEL_WIND_UP;
  return DEFAULT_KB_RECOVERY;
}
