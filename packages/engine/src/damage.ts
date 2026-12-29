import type { DamageRange, WeaponData } from './types.js';

export type { DamageRange };

const MIN_DAMAGE_MASTERY_FACTOR = 0.9;
const THROWING_STAR_MAX_COEFF = 5.0;
const THROWING_STAR_MIN_COEFF = 2.5;

/** In-game TMA hard cap (PR #45). */
export const TMA_CAP = 1999;

export function getWeaponMultiplier(
  weaponData: WeaponData,
  weaponType: string,
  attackType: 'slash' | 'stab' = 'slash',
  attackRatio?: { slash: number; stab: number },
): number {
  const weapon = weaponData.types.find((w) => w.name === weaponType);
  if (!weapon) throw new Error(`Unknown weapon type: ${weaponType}`);
  if (attackRatio) {
    return weapon.slashMultiplier * attackRatio.slash + weapon.stabMultiplier * attackRatio.stab;
  }
  return attackType === 'stab' ? weapon.stabMultiplier : weapon.slashMultiplier;
}

export function calculateDamageRange(
  primaryStat: number,
  secondaryStat: number,
  weaponMultiplier: number,
  mastery: number,
  totalAttack: number,
): DamageRange {
  const max = Math.floor(((primaryStat * weaponMultiplier + secondaryStat) * totalAttack) / 100);
  const min = Math.floor(
    ((primaryStat * weaponMultiplier * MIN_DAMAGE_MASTERY_FACTOR * mastery + secondaryStat) * totalAttack) / 100,
  );
  return { min, max, average: (min + max) / 2 };
}

export function calculateThrowingStarRange(luk: number, totalAttack: number): DamageRange {
  const max = Math.floor((THROWING_STAR_MAX_COEFF * luk * totalAttack) / 100);
  const min = Math.floor((THROWING_STAR_MIN_COEFF * luk * totalAttack) / 100);
  return { min, max, average: (min + max) / 2 };
}

export function calculateMagicDamageRange(
  tma: number,
  int: number,
  mastery: number,
  spellAmp: number = 1,
  weaponAmp: number = 1,
): DamageRange {
  tma = Math.min(TMA_CAP, tma);
  const amp = spellAmp * weaponAmp;
  const max = Math.floor(((tma * tma / 1000 + tma) / 30 + int / 200) * amp);
  const min = Math.floor(
    ((tma * tma / 1000 + tma * mastery * MIN_DAMAGE_MASTERY_FACTOR) / 30 + int / 200) * amp,
  );
  return { min, max, average: (min + max) / 2 };
}

export function calculateAdjustedRange(damageRange: DamageRange, rangeCap: number): number {
  if (rangeCap > damageRange.max) return damageRange.average;
  if (rangeCap <= damageRange.min) return rangeCap;
  const ratio = (rangeCap - damageRange.min) / (damageRange.max - damageRange.min);
  return ((rangeCap + damageRange.min) / 2) * ratio + rangeCap * (1 - ratio);
}

export function calculateRangeCap(damageCap: number, skillDamagePercent: number): number {
  return damageCap / (skillDamagePercent / 100);
}
