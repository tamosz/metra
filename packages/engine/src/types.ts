/** Weapon type multipliers for the v62 damage formula. */
export interface WeaponType {
  name: string;
  /** Multiplier applied to primary stat in the damage formula (slash/default). */
  slashMultiplier: number;
  /** Multiplier applied to primary stat for stab attacks (axes/BWs only). */
  stabMultiplier: number;
}

export interface WeaponData {
  types: WeaponType[];
}

/** Attack speed lookup table: effective speed → attack time in seconds. */
export interface AttackSpeedEntry {
  /** Effective weapon speed tier (2-6). */
  speed: number;
  /** Attack time in seconds for each skill category. */
  times: Record<string, number>;
}

export interface AttackSpeedData {
  /** Skill category names (e.g., "Brandish", "Strafe/Snipe"). */
  categories: string[];
  entries: AttackSpeedEntry[];
}

/** MW buff multiplier by skill level. */
export interface MWEntry {
  level: number;
  multiplier: number;
}

export type MWData = MWEntry[];

/** A single skill's damage properties. */
export interface SkillEntry {
  name: string;
  /** Base power before multiplier. */
  basePower: number;
  /** Damage multiplier applied to base power. */
  multiplier: number;
  /** Number of damage lines per attack. */
  hitCount: number;
  /** Attack speed category name (must match AttackSpeedData categories). */
  speedCategory: string;
  /** Weapon types this skill variant uses (e.g., "2H Sword"). */
  weaponType: string;
  /** Attack type: 'slash' (default) or 'stab'. Determines which weapon multiplier is used. */
  attackType?: 'slash' | 'stab';
  /** Swing/stab ratio for skills that alternate between slash and stab attacks.
   *  e.g., BW Blast uses 3:2 swing/stab → { slash: 0.6, stab: 0.4 }.
   *  When present, getWeaponMultiplier computes a weighted average. */
  attackRatio?: { slash: number; stab: number };
  /** Built-in crit rate (e.g., TT has 0.50). Additive with SE crit rate. */
  builtInCritRate?: number;
  /** Built-in crit damage bonus added to basePower on crit. */
  builtInCritDamageBonus?: number;
  /** Per-skill SE crit formula override. When set, overrides the class-level seCritFormula. */
  seCritFormula?: 'addBeforeMultiply' | 'multiplicative' | 'scaleOnBase';
  /** Group name for skills that combine into a single rotation.
   *  Skills sharing a comboGroup have their DPS summed in simulation output.
   *  e.g., Barrage hits + Demolition form one combo with a shared attack cycle. */
  comboGroup?: string;
  /** Fixed average damage per attack, bypassing the normal damage formula.
   *  Used for skills like Snipe that deal set damage regardless of stats. */
  fixedDamage?: number;
  /** Elemental tag for damage advantage scenarios (e.g., "Holy", "Ice", "Lightning"). */
  element?: string;
  /** List of elements the skill can adapt to (e.g., Paladin F/I/L Charge picks the best).
   *  Mutually exclusive with `element` — a skill has a fixed element or adaptive options, not both. */
  elementOptions?: string[];
  /** Maximum number of targets this skill can hit per attack. Default 1 (single-target). */
  maxTargets?: number;
  /** Per-bounce damage decay multiplier for skills like Chain Lightning.
   *  Each bounce deals this fraction of the previous bounce's damage (e.g., 0.7 = 70%).
   *  When set, multi-target scaling uses geometric series instead of flat multiplication. */
  bounceDecay?: number;
  /** If true, skill is excluded from simulation output (e.g., standalone Demolition when combo is strictly better). */
  hidden?: boolean;
  /** If false, skill is shown only when "show all skills" is toggled on. Default true. */
  headline?: boolean;
  /** Tooltip text shown next to the skill name in rankings. */
  description?: string;
  /** Group name for element variant competition. Skills sharing a group are compared
   *  after DPS calculation; only the highest-DPS variant survives in output.
   *  e.g., Holy Blast and Charge Blast both have elementVariantGroup: "Blast (Sword)". */
  elementVariantGroup?: string;
  /** Name template with {element} placeholder, resolved at simulation time when
   *  the best element is picked from elementOptions.
   *  e.g., "Blast ({element} Charge, Sword)" → "Blast (Fire Charge, Sword)". */
  nameTemplate?: string;
  /** KB recovery time override (seconds). 0 for i-frame skills (Demolition, Barrage). Omit for auto-detect. */
  knockbackRecovery?: number;
  /** If true, this skill benefits from Bullseye's 1.2× single-target damage amplification. */
  bullseye?: boolean;
}

/** A component of a mixed rotation: a skill and what fraction of time is spent on it. */
export interface MixedRotationComponent {
  /** Skill name (must match a SkillEntry.name in the same class). */
  skill: string;
  /** Fraction of time spent on this skill (0–1). All weights in a rotation should sum to 1. */
  weight: number;
}

/** A time-weighted mix of skills, representing a practical rotation estimate. */
export interface MixedRotation {
  /** Display name for the rotation (appears in charts/tables). */
  name: string;
  /** Tooltip text explaining the assumptions behind the rotation estimate. */
  description: string;
  /** Component skills and their time weights. */
  components: MixedRotationComponent[];
  /** If false, rotation is shown only when "show all skills" is toggled on. Default true. */
  headline?: boolean;
}

/** The four primary stats in Royals. */
export type StatName = 'STR' | 'DEX' | 'INT' | 'LUK';

/** All skills for a single class. */
export interface ClassSkillData {
  className: string;
  /** Skill mastery value (0-1). Hero sword mastery = 0.6. */
  mastery: number;
  /** Primary stat name. */
  primaryStat: StatName;
  /** Secondary stat name(s). Array when multiple stats contribute (e.g., Shadower uses STR + DEX). */
  secondaryStat: StatName | StatName[];
  /** SE crit rate (fraction of attacks that crit with SE). */
  sharpEyesCritRate: number;
  /** SE critical damage bonus added to base power. */
  sharpEyesCritDamageBonus: number;
  /**
   * SE crit damage formula variant.
   * - "addBeforeMultiply" (default): critDmg% = (basePower + bonus) * multiplier
   * - "multiplicative" (mages): critDmg% = basePower * multiplier * bonus / 100  (1.4× with SE)
   * - "scaleOnBase": critDmg% = basePower * multiplier * (1 + bonus/100)
   */
  seCritFormula?: 'addBeforeMultiply' | 'multiplicative' | 'scaleOnBase';
  /**
   * Which damage formula to use.
   * - "standard" (default): warrior-style (primary * weapMult + secondary) * totalAtk / 100
   * - "throwingStar": Night Lord-style 5.0 * LUK * totalAtk / 100
   * - "magic": mage TMA-based formula with spell/weapon amplification
   */
  damageFormula?: 'standard' | 'throwingStar' | 'magic';
  /** Element Amplification multiplier for mages (1.4 for Archmage, 1.0 for Bishop). Default 1. */
  spellAmplification?: number;
  /** Elemental Staff/Wand bonus multiplier for mages (1.25 for Archmage, 1.0 for Bishop). Default 1. */
  weaponAmplification?: number;
  /** Power Stance rate (0-1). Warriors 0.9, Bucc 0.9. Default 0. */
  stanceRate?: number;
  /** Shadow Shifter dodge rate (0-1). Night Lord 0.30, Shadower 0.40. Default 0. */
  shadowShifterRate?: number;
  skills: SkillEntry[];
  /** Optional mixed rotation estimates (time-weighted skill blends, not fixed rotation cycles). */
  mixedRotations?: MixedRotation[];
}

/** Bundle of shared game data tables passed through the simulation pipeline. */
export interface GameData {
  weaponData: WeaponData;
  attackSpeedData: AttackSpeedData;
  mwData: MWData;
}

/** A character's gear and stat setup for simulation. */
export interface CharacterBuild {
  className: string;
  /** Base stats before any gear or buffs. */
  baseStats: {
    STR: number;
    DEX: number;
    INT: number;
    LUK: number;
  };
  /** Total stats from gear (added on top of MW-boosted base stats). */
  gearStats: {
    STR: number;
    DEX: number;
    INT: number;
    LUK: number;
  };
  /** Total weapon attack from all gear sources. */
  totalWeaponAttack: number;
  /** Weapon type name (must match WeaponData). */
  weaponType: string;
  /** Base weapon speed before booster/SI. */
  weaponSpeed: number;
  /** Attack potion WATK bonus. */
  attackPotion: number;
  /** Projectile WATK bonus (0 for melee). */
  projectile: number;
  /** Whether echo of hero is active (4% WATK bonus). */
  echoActive: boolean;
  /** MW skill level (0-30). */
  mwLevel: number;
  /** Whether Speed Infusion is active. */
  speedInfusion: boolean;
  /** Whether Sharp Eyes is active. */
  sharpEyes: boolean;
  /** Whether Shadow Partner is active (1.5× damage multiplier). */
  shadowPartner?: boolean;
  /** Character avoidability stat. Computed from stats at build time; recomputed at simulation time when MW changes. */
  avoidability?: number;
  /** Equipment innate avoidability (Zhelm, shoes, etc). Used to recompute avoidability when buffs change. */
  equipmentAvoid?: number;
  /** Whether Bullseye is active (1.2× damage for marked skills). Default: true when undefined. */
  bullseye?: boolean;
}

/** Knockback model metadata attached to simulation results when KB is active. */
export interface KnockbackInfo {
  dodgeChance: number;
  kbProbability: number;
  uptime: number;
  recoveryTime: number;
}

/** DPS breakdown for a single sub-skill within a combo group or mixed rotation. */
export interface ComboSubResult {
  skillName: string;
  dps: {
    skillName: string;
    attackTime: number;
    damageRange: { min: number; max: number; average: number };
    skillDamagePercent: number;
    critDamagePercent: number;
    adjustedRangeNormal: number;
    adjustedRangeCrit: number;
    averageDamage: number;
    dps: number;
    uncappedDps: number;
    capLossPercent: number;
    totalCritRate: number;
    hitCount: number;
    hasShadowPartner: boolean;
  };
  weight?: number;
}
