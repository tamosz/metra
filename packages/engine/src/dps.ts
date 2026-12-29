import type {
  CharacterBuild,
  ClassSkillData,
  DamageRange,
  DpsResult,
  GameData,
  SkillEntry,
} from './types.js';
import { calculateTotalAttack, calculateTotalStats, calculateMageEcho } from './buffs.js';
import {
  calculateDamageRange,
  calculateThrowingStarRange,
  calculateMagicDamageRange,
  calculateAdjustedRange,
  getWeaponMultiplier,
} from './damage.js';
import { resolveEffectiveWeaponSpeed, lookupAttackTime } from './attack-speed.js';

export type { DpsResult };

const DAMAGE_CAP = 199999;
const SHADOW_PARTNER_MULTIPLIER = 1.5;
const BULLSEYE_MULTIPLIER = 1.2;

function getEffectiveMultiplier(skill: SkillEntry, build: CharacterBuild): number {
  return skill.multiplier * (skill.bullseye && build.bullseye !== false ? BULLSEYE_MULTIPLIER : 1);
}

function calculateCritDamage(
  skill: SkillEntry,
  classData: ClassSkillData,
  sharpEyes: boolean,
  build: CharacterBuild,
): { critDamagePercent: number; totalCritRate: number } {
  const totalCritRate = Math.min((skill.builtInCritRate ?? 0) + (sharpEyes ? classData.sharpEyesCritRate : 0), 1.0);
  const totalCritBonus = (skill.builtInCritDamageBonus ?? 0) + (sharpEyes ? classData.sharpEyesCritDamageBonus : 0);
  const effectiveMultiplier = getEffectiveMultiplier(skill, build);
  const formula = skill.seCritFormula ?? classData.seCritFormula ?? 'addBeforeMultiply';
  const critDamagePercent =
    formula === 'multiplicative'
      ? (skill.basePower * effectiveMultiplier * totalCritBonus) / 100
      : formula === 'scaleOnBase'
        ? skill.basePower * effectiveMultiplier * (1 + totalCritBonus / 100)
        : (skill.basePower + totalCritBonus) * effectiveMultiplier;
  return { critDamagePercent, totalCritRate };
}

function calculateBaseDamageRange(
  build: CharacterBuild,
  classData: ClassSkillData,
  skill: SkillEntry,
  gameData: GameData,
): DamageRange {
  const { weaponData, mwData } = gameData;
  const { primary, secondary } = calculateTotalStats(build, classData, mwData);
  const damageFormula = classData.damageFormula ?? 'standard';

  if (damageFormula === 'magic') {
    const mageEcho = build.echoActive
      ? calculateMageEcho(primary, build.totalWeaponAttack, build.attackPotion)
      : 0;
    const tma = primary + build.totalWeaponAttack + build.attackPotion + mageEcho;
    return calculateMagicDamageRange(
      tma, primary, classData.mastery,
      classData.spellAmplification ?? 1,
      classData.weaponAmplification ?? 1,
    );
  }
  if (damageFormula === 'throwingStar') {
    return calculateThrowingStarRange(primary, calculateTotalAttack(build));
  }
  if (damageFormula !== 'standard') {
    throw new Error(`Unknown damage formula: ${damageFormula}`);
  }
  // Use build.weaponType so gear templates can override weapon category (e.g., 1H vs 2H BW).
  const weaponMultiplier = getWeaponMultiplier(weaponData, build.weaponType, skill.attackType, skill.attackRatio);
  return calculateDamageRange(primary, secondary, weaponMultiplier, classData.mastery, calculateTotalAttack(build));
}

function toEffectiveMultiplier(damagePercent: number, isMagic: boolean): number {
  return isMagic ? damagePercent : damagePercent / 100;
}

function calculateAverageDamage(
  damageRange: DamageRange,
  skillDamagePercent: number,
  critDamagePercent: number,
  totalCritRate: number,
  hitCount: number,
  isMagic: boolean,
  shadowPartner: boolean | undefined,
  elementModifier: number = 1,
) {
  const skillMultiplier = toEffectiveMultiplier(skillDamagePercent, isMagic) * elementModifier;
  const critMultiplier = toEffectiveMultiplier(critDamagePercent, isMagic) * elementModifier;
  const adjustedRangeNormal = calculateAdjustedRange(damageRange, DAMAGE_CAP / skillMultiplier);
  const adjustedRangeCrit = calculateAdjustedRange(damageRange, DAMAGE_CAP / critMultiplier);

  let averageDamage: number;
  let uncappedAverageDamage: number;
  if (totalCritRate > 0) {
    const normalRate = 1 - totalCritRate;
    averageDamage =
      (skillMultiplier * normalRate * adjustedRangeNormal +
        critMultiplier * totalCritRate * adjustedRangeCrit) * hitCount;
    uncappedAverageDamage =
      (skillMultiplier * normalRate + critMultiplier * totalCritRate) * damageRange.average * hitCount;
  } else {
    averageDamage = skillMultiplier * adjustedRangeNormal * hitCount;
    uncappedAverageDamage = skillMultiplier * damageRange.average * hitCount;
  }

  if (shadowPartner) {
    averageDamage *= SHADOW_PARTNER_MULTIPLIER;
    uncappedAverageDamage *= SHADOW_PARTNER_MULTIPLIER;
  }
  return { adjustedRangeNormal, adjustedRangeCrit, averageDamage, uncappedAverageDamage };
}

export function calculateSkillDps(
  build: CharacterBuild,
  classData: ClassSkillData,
  skill: SkillEntry,
  gameData: GameData,
  elementModifier: number = 1,
): DpsResult {
  const si = classData.damageFormula === 'magic' ? false : build.speedInfusion;
  const effectiveSpeed = resolveEffectiveWeaponSpeed(build.weaponSpeed, si);
  const attackTime = lookupAttackTime(gameData.attackSpeedData, effectiveSpeed, skill.speedCategory);

  if (skill.fixedDamage != null) {
    const totalDamage = skill.fixedDamage * skill.hitCount;
    const dps = totalDamage / attackTime;
    return {
      skillName: skill.name,
      attackTime,
      damageRange: { min: skill.fixedDamage, max: skill.fixedDamage, average: skill.fixedDamage },
      skillDamagePercent: 0,
      critDamagePercent: 0,
      adjustedRangeNormal: 0,
      adjustedRangeCrit: 0,
      averageDamage: totalDamage,
      dps,
      uncappedDps: dps,
      capLossPercent: 0,
      totalCritRate: 0,
      hitCount: skill.hitCount,
      hasShadowPartner: !!build.shadowPartner,
    };
  }

  const skillDamagePercent = skill.basePower * getEffectiveMultiplier(skill, build);
  const { critDamagePercent, totalCritRate } = calculateCritDamage(skill, classData, build.sharpEyes, build);
  const damageRange = calculateBaseDamageRange(build, classData, skill, gameData);
  const isMagic = (classData.damageFormula ?? 'standard') === 'magic';
  const { adjustedRangeNormal, adjustedRangeCrit, averageDamage, uncappedAverageDamage } =
    calculateAverageDamage(
      damageRange, skillDamagePercent, critDamagePercent, totalCritRate,
      skill.hitCount, isMagic, build.shadowPartner, elementModifier,
    );

  const dps = averageDamage / attackTime;
  const uncappedDps = uncappedAverageDamage / attackTime;
  // Guard against negative zero/epsilon from FP non-associativity when uncapped.
  const capLossPercent = uncappedDps > 0 ? Math.max(0, ((uncappedDps - dps) / uncappedDps) * 100) : 0;

  return {
    skillName: skill.name,
    attackTime,
    damageRange,
    skillDamagePercent,
    critDamagePercent,
    adjustedRangeNormal,
    adjustedRangeCrit,
    averageDamage,
    dps,
    uncappedDps,
    capLossPercent,
    totalCritRate,
    hitCount: skill.hitCount,
    hasShadowPartner: !!build.shadowPartner,
  };
}
