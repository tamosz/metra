// @metra/engine — public API
// Pure functions for Royals balance simulation. No dependencies.
// No filesystem I/O, no side effects, safe for browser and Node.

// Types and constants
export {
  type StatName,
  type WeaponType,
  type WeaponData,
  type AttackSpeedEntry,
  type AttackSpeedData,
  type MWEntry,
  type MWData,
  type SkillEntry,
  type MixedRotationComponent,
  type MixedRotation,
  type ClassSkillData,
  type CharacterBuild,
  type GameData,
  type KnockbackInfo,
  type ComboSubResult,
} from './types.js';

// Damage calculation
export {
  calculateDamageRange,
  calculateThrowingStarRange,
  calculateMagicDamageRange,
  calculateAdjustedRange,
  calculateRangeCap,
  getWeaponMultiplier,
  TMA_CAP,
  type DamageRange,
} from './damage.js';

// Buff calculation
export {
  applyMW,
  getMWMultiplier,
  calculateEcho,
  calculateMageEcho,
  calculateTotalAttack,
  calculateTotalStats,
} from './buffs.js';

// Attack speed
export {
  resolveEffectiveWeaponSpeed,
  lookupAttackTime,
} from './attack-speed.js';

// DPS
export { calculateSkillDps, type DpsResult } from './dps.js';

// Class skill evaluation (shared by simulator and party engine)
export {
  evaluateClassSkills,
  scaleDpsResult,
  targetCountFactor,
  type SkillEvaluationOptions,
  type EvaluatedSkillResult,
} from './evaluate.js';

// Knockback
export {
  calculateDodgeChance,
  calculateKnockbackProbability,
  calculateKnockbackUptime,
  getKnockbackRecovery,
  computeAvoidability,
  DEFAULT_KB_RECOVERY,
  CHANNEL_WIND_UP,
} from './knockback.js';

// Marginal gains
export { calculateMarginalGains, type MarginalGain } from './marginal.js';

// Build-level DPS
export { calculateBuildDps, type SkillDpsRow, type BuildDpsResult } from './build-dps.js';

// Party simulation
export {
  resolvePartyBuffs,
  evaluateMemberBestSkill,
  simulateParty,
  computeBuffAttribution,
  type PartyMember,
  type Party,
  type PartyBuffState,
  type PartySimulationOptions,
  type PartyMemberResult,
  type PartySimulationResult,
} from './party.js';

// Party optimization
export {
  findOptimalParty,
  type OptimizationConstraints,
  type OptimizationResult,
} from './party-optimization.js';

// Gear resolution (pure, browser- and Node-safe)
export {
  computeGearTotals,
  scaleBudget,
  computeBuildFromBudget,
  computeBuildAtPowerLevel,
  resolveMageBuild,
  type ClassBase,
  type GearBudget,
  type GearBreakdown,
} from './gear-resolver.js';

// Party presets
export { PARTY_PRESETS, type PresetParty } from './party-presets.js';
