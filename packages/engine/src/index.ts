export type {
  StatName, WeaponType, WeaponData, AttackSpeedEntry, AttackSpeedData,
  MWEntry, MWData, DamageRange, DpsResult, SkillEntry, MixedRotationComponent,
  MixedRotation, ClassSkillData, CharacterBuild, GameData, KnockbackInfo, ComboSubResult,
} from './types.js';
export {
  calculateDamageRange, calculateThrowingStarRange, calculateMagicDamageRange,
  calculateAdjustedRange, calculateRangeCap, getWeaponMultiplier, TMA_CAP,
} from './damage.js';
export {
  applyMW, getMWMultiplier, calculateEcho, calculateMageEcho,
  calculateTotalAttack, calculateTotalStats,
} from './buffs.js';
export { resolveEffectiveWeaponSpeed, lookupAttackTime } from './attack-speed.js';
export { calculateSkillDps } from './dps.js';
export {
  evaluateClassSkills, scaleDpsResult, targetCountFactor,
  type SkillEvaluationOptions, type EvaluatedSkillResult,
} from './evaluate.js';
export {
  calculateDodgeChance, calculateKnockbackProbability, calculateKnockbackUptime,
  getKnockbackRecovery, computeAvoidability, DEFAULT_KB_RECOVERY, CHANNEL_WIND_UP,
} from './knockback.js';
export { calculateMarginalGains, type MarginalGain } from './marginal.js';
export { calculateBuildDps, type SkillDpsRow, type BuildDpsResult } from './build-dps.js';
export {
  resolvePartyBuffs, evaluateMemberBestSkill, simulateParty, computeBuffAttribution,
  type PartyMember, type Party, type PartyBuffState, type PartySimulationOptions,
  type PartyMemberResult, type PartySimulationResult,
} from './party.js';
export {
  findOptimalParty, type OptimizationConstraints, type OptimizationResult,
} from './party-optimization.js';
export {
  computeGearTotals, scaleBudget, computeBuildFromBudget, computeBuildAtPowerLevel,
  resolveMageBuild, type ClassBase, type GearBudget, type GearBreakdown,
} from './gear-resolver.js';
export { PARTY_PRESETS, type PresetParty } from './party-presets.js';
