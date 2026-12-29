export interface WeaponType {
  name: string;
  slashMultiplier: number;
  stabMultiplier: number;
}

export interface WeaponData {
  types: WeaponType[];
}

export interface AttackSpeedEntry {
  speed: number;
  times: Record<string, number>;
}

export interface AttackSpeedData {
  categories: string[];
  entries: AttackSpeedEntry[];
}

export interface MWEntry {
  level: number;
  multiplier: number;
}

export type MWData = MWEntry[];

export interface DamageRange {
  min: number;
  max: number;
  average: number;
}

export interface DpsResult {
  skillName: string;
  attackTime: number;
  damageRange: DamageRange;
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
}

export interface SkillEntry {
  name: string;
  basePower: number;
  multiplier: number;
  hitCount: number;
  speedCategory: string;
  weaponType: string;
  attackType?: 'slash' | 'stab';
  attackRatio?: { slash: number; stab: number };
  builtInCritRate?: number;
  builtInCritDamageBonus?: number;
  seCritFormula?: 'addBeforeMultiply' | 'multiplicative' | 'scaleOnBase';
  comboGroup?: string;
  fixedDamage?: number;
  element?: string;
  elementOptions?: string[];
  maxTargets?: number;
  bounceDecay?: number;
  hidden?: boolean;
  headline?: boolean;
  description?: string;
  elementVariantGroup?: string;
  nameTemplate?: string;
  knockbackRecovery?: number;
  bullseye?: boolean;
}

export interface MixedRotationComponent {
  skill: string;
  weight: number;
}

export interface MixedRotation {
  name: string;
  description: string;
  components: MixedRotationComponent[];
  headline?: boolean;
}

export type StatName = 'STR' | 'DEX' | 'INT' | 'LUK';

export interface ClassSkillData {
  className: string;
  mastery: number;
  primaryStat: StatName;
  secondaryStat: StatName | StatName[];
  sharpEyesCritRate: number;
  sharpEyesCritDamageBonus: number;
  seCritFormula?: 'addBeforeMultiply' | 'multiplicative' | 'scaleOnBase';
  damageFormula?: 'standard' | 'throwingStar' | 'magic';
  spellAmplification?: number;
  weaponAmplification?: number;
  stanceRate?: number;
  shadowShifterRate?: number;
  skills: SkillEntry[];
  mixedRotations?: MixedRotation[];
}

export interface GameData {
  weaponData: WeaponData;
  attackSpeedData: AttackSpeedData;
  mwData: MWData;
}

export interface CharacterBuild {
  className: string;
  baseStats: { STR: number; DEX: number; INT: number; LUK: number };
  gearStats: { STR: number; DEX: number; INT: number; LUK: number };
  totalWeaponAttack: number;
  weaponType: string;
  weaponSpeed: number;
  attackPotion: number;
  projectile: number;
  echoActive: boolean;
  mwLevel: number;
  speedInfusion: boolean;
  sharpEyes: boolean;
  shadowPartner?: boolean;
  avoidability?: number;
  equipmentAvoid?: number;
  bullseye?: boolean;
}

export interface KnockbackInfo {
  dodgeChance: number;
  kbProbability: number;
  uptime: number;
  recoveryTime: number;
}

export interface ComboSubResult {
  skillName: string;
  dps: DpsResult;
  weight?: number;
}
