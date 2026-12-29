import type { AttackSpeedData } from './types.js';

export function resolveEffectiveWeaponSpeed(baseSpeed: number, speedInfusion: boolean): number {
  return Math.max(2, baseSpeed - (speedInfusion ? 4 : 2));
}

export function lookupAttackTime(
  attackSpeedData: AttackSpeedData,
  effectiveSpeed: number,
  skillCategory: string,
): number {
  let entry = attackSpeedData.entries.find((e) => e.speed === effectiveSpeed);
  if (!entry) {
    // Approximate match (spreadsheet VLOOKUP TRUE): largest speed <= effectiveSpeed.
    const sorted = [...attackSpeedData.entries]
      .filter((e) => e.speed <= effectiveSpeed)
      .sort((a, b) => b.speed - a.speed);
    if (sorted.length === 0) {
      throw new Error(`No attack speed entry found for effective speed ${effectiveSpeed}`);
    }
    entry = sorted[0];
  }
  const time = entry.times[skillCategory];
  if (time === undefined) throw new Error(`Unknown skill category: ${skillCategory}`);
  return time;
}
