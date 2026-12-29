import { calculateSkillDps, type DpsResult } from './dps.js';
import {
  calculateDodgeChance,
  calculateKnockbackProbability,
  calculateKnockbackUptime,
  computeAvoidability,
  getKnockbackRecovery,
} from './knockback.js';
import type {
  CharacterBuild,
  ClassSkillData,
  ComboSubResult,
  GameData,
  KnockbackInfo,
  MixedRotation,
  SkillEntry,
} from './types.js';

export interface SkillEvaluationOptions {
  /** Physical Damage Reduction (0–1). Applied as multiplier (1 - pdr). */
  pdr?: number;
  /** Number of mobs available for multi-target scaling. */
  targetCount?: number;
  /** Element → damage multiplier map applied before damage cap. */
  elementModifiers?: Record<string, number>;
  /** Boss attack interval in seconds. KB model only activates when > 0. */
  bossAttackInterval?: number;
  /** Boss accuracy value. Defaults to Infinity (dodge ≈ 0). */
  bossAccuracy?: number;
  /** Mixed rotation weight overrides keyed by "ClassName.Rotation Name". */
  efficiencyOverrides?: Record<string, number[]>;
  /** When true, element variant competition compares uncapped DPS instead of capped DPS. */
  useUncappedForSelection?: boolean;
}

export interface EvaluatedSkillResult {
  skillName: string;
  dps: DpsResult;
  description?: string;
  headline?: boolean;
  maxTargets?: number;
  comparisonKey?: string;
  isComposite?: boolean;
  comboSubResults?: ComboSubResult[];
  kb?: KnockbackInfo;
}

/**
 * Scale a DPS result's damage values (dps, averageDamage, uncappedDps) by a factor.
 * Used for PDR, multi-target scaling, and knockback uptime.
 */
export function scaleDpsResult(result: DpsResult, factor: number): DpsResult {
  return {
    ...result,
    dps: result.dps * factor,
    averageDamage: result.averageDamage * factor,
    uncappedDps: result.uncappedDps * factor,
  };
}

/**
 * Compute the multi-target scaling factor.
 * When bounceDecay is in (0, 1), uses a geometric series: (1 - d^n) / (1 - d).
 * Otherwise, flat linear scaling by effectiveTargets.
 */
export function targetCountFactor(effectiveTargets: number, bounceDecay?: number): number {
  if (bounceDecay != null && bounceDecay > 0 && bounceDecay < 1) {
    const clamped = Math.max(0.01, bounceDecay);
    return (1 - clamped ** effectiveTargets) / (1 - clamped);
  }
  return effectiveTargets;
}

function resolveElementModifier(
  skill: SkillEntry,
  elementModifiers?: Record<string, number>,
): { modifier: number; selectedElement?: string } {
  if (!elementModifiers) return { modifier: 1 };
  if (skill.element) {
    return { modifier: elementModifiers[skill.element] ?? 1 };
  }
  if (skill.elementOptions) {
    let bestMod = 1;
    let selectedElement: string | undefined;
    for (const element of skill.elementOptions) {
      const mod = elementModifiers[element] ?? 1;
      if (mod > bestMod) {
        bestMod = mod;
        selectedElement = element;
      }
    }
    return { modifier: bestMod, selectedElement };
  }
  return { modifier: 1 };
}

function computeCapLoss(capped: number, uncapped: number): number {
  return uncapped > 0 ? Math.max(0, ((uncapped - capped) / uncapped) * 100) : 0;
}

function groupByKey<T>(items: T[], getKey: (item: T) => string | undefined): {
  ungrouped: T[];
  groups: Map<string, T[]>;
} {
  const ungrouped: T[] = [];
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = getKey(item);
    if (key) {
      const list = groups.get(key);
      if (list) list.push(item);
      else groups.set(key, [item]);
    } else {
      ungrouped.push(item);
    }
  }
  return { ungrouped, groups };
}

function aggregateWeighted(
  entries: { result: EvaluatedSkillResult; weight: number }[],
  skillName: string,
  extra: Partial<EvaluatedSkillResult>,
  includeWeights: boolean,
): EvaluatedSkillResult {
  const first = entries[0].result;
  const totalDps = entries.reduce((sum, e) => sum + e.result.dps.dps * e.weight, 0);
  const totalAvgDamage = entries.reduce((sum, e) => sum + e.result.dps.averageDamage * e.weight, 0);
  const totalUncappedDps = entries.reduce((sum, e) => sum + e.result.dps.uncappedDps * e.weight, 0);
  const maxTargets = Math.max(...entries.map((e) => e.result.maxTargets ?? 1));

  return {
    skillName,
    ...extra,
    ...(maxTargets > 1 ? { maxTargets } : {}),
    isComposite: true,
    comboSubResults: entries.map(({ result, weight }) => ({
      skillName: result.skillName,
      dps: result.dps,
      ...(includeWeights ? { weight } : {}),
    })),
    dps: {
      ...first.dps,
      skillName,
      dps: totalDps,
      averageDamage: totalAvgDamage,
      uncappedDps: totalUncappedDps,
      capLossPercent: computeCapLoss(totalDps, totalUncappedDps),
    },
  };
}

/**
 * Evaluate all skills for a single class & build under the given scenario options.
 * Handles element modifiers, PDR, multi-target scaling, knockback uptime,
 * element variant competition, combo groups, and mixed rotations.
 */
export function evaluateClassSkills(
  build: CharacterBuild,
  classData: ClassSkillData,
  gameData: GameData,
  options: SkillEvaluationOptions = {},
): EvaluatedSkillResult[] {
  const kbActive = options.bossAttackInterval != null && options.bossAttackInterval > 0;
  let kbDodgeChance = 0;
  let kbProbability = 0;
  if (kbActive) {
    const isThief = (classData.shadowShifterRate ?? 0) > 0;
    const avoidability = computeAvoidability(build, gameData.mwData, build.equipmentAvoid ?? 0);
    kbDodgeChance = calculateDodgeChance(
      avoidability,
      options.bossAccuracy ?? Infinity,
      isThief ? { minDodge: 0.05, maxDodge: 0.95 } : undefined,
    );
    kbProbability = calculateKnockbackProbability(
      kbDodgeChance,
      classData.stanceRate ?? 0,
      classData.shadowShifterRate ?? 0,
    );
  }

  const skillResults: { skill: SkillEntry; result: EvaluatedSkillResult }[] = [];
  const skillResultsByName = new Map<string, EvaluatedSkillResult>();

  for (const skill of classData.skills) {
    const { modifier: elementModifier, selectedElement } = resolveElementModifier(
      skill,
      options.elementModifiers,
    );

    const dps = calculateSkillDps(build, classData, skill, gameData, elementModifier);
    let effectiveDps = options.pdr != null ? scaleDpsResult(dps, 1 - options.pdr) : dps;

    if (options.targetCount != null && options.targetCount > 1) {
      const effectiveTargets = Math.min(skill.maxTargets ?? 1, options.targetCount);
      if (effectiveTargets > 1) {
        effectiveDps = scaleDpsResult(effectiveDps, targetCountFactor(effectiveTargets, skill.bounceDecay));
      }
    }

    let kbInfo: KnockbackInfo | undefined;
    if (kbActive) {
      const recoveryTime = getKnockbackRecovery(skill, effectiveDps.attackTime);
      const uptime = calculateKnockbackUptime(kbProbability, options.bossAttackInterval!, recoveryTime);
      effectiveDps = scaleDpsResult(effectiveDps, uptime);
      kbInfo = { dodgeChance: kbDodgeChance, kbProbability, uptime, recoveryTime };
    }

    const skillName =
      selectedElement && skill.nameTemplate
        ? skill.nameTemplate.replace('{element}', selectedElement)
        : skill.name;

    const effectiveMaxTargets = skill.maxTargets ?? 1;
    const result: EvaluatedSkillResult = {
      skillName,
      dps: effectiveDps,
      ...(skill.description ? { description: skill.description } : {}),
      ...(skill.headline === false ? { headline: false } : {}),
      ...(effectiveMaxTargets > 1 ? { maxTargets: effectiveMaxTargets } : {}),
      ...(kbInfo ? { kb: kbInfo } : {}),
    };

    // Store all skills (including hidden) for mixed rotation lookups
    skillResultsByName.set(skill.name, result);
    if (!skill.hidden) skillResults.push({ skill, result });
  }

  // Resolve element variant groups: highest-DPS variant survives as headline
  const pickScore = (r: EvaluatedSkillResult) =>
    options.useUncappedForSelection ? r.dps.uncappedDps : r.dps.dps;
  const variantSplit = groupByKey(skillResults, (e) => e.skill.elementVariantGroup);
  const afterVariants = [...variantSplit.ungrouped];
  for (const [group, entries] of variantSplit.groups) {
    const winner = entries.reduce((best, entry) =>
      pickScore(entry.result) > pickScore(best.result) ? entry : best,
    );
    const { headline: _, ...rest } = winner.result;
    afterVariants.push({ skill: winner.skill, result: { ...rest, comparisonKey: group } });
  }

  // Aggregate combo groups
  const comboSplit = groupByKey(afterVariants, (e) => e.skill.comboGroup);
  const results: EvaluatedSkillResult[] = comboSplit.ungrouped.map((e) => e.result);
  for (const [groupName, entries] of comboSplit.groups) {
    const isHeadline = entries.some((e) => e.result.headline !== false);
    results.push(
      aggregateWeighted(
        entries.map((e) => ({ result: e.result, weight: 1 })),
        groupName,
        isHeadline ? {} : { headline: false },
        false,
      ),
    );
  }

  // Process mixed rotations
  if (classData.mixedRotations) {
    results.push(
      ...evaluateMixedRotations(
        classData.mixedRotations,
        skillResultsByName,
        classData.className,
        options.efficiencyOverrides,
      ),
    );
  }

  return results;
}

function evaluateMixedRotations(
  mixedRotations: MixedRotation[],
  allSkillResults: Map<string, EvaluatedSkillResult>,
  className: string,
  efficiencyOverrides?: Record<string, number[]>,
): EvaluatedSkillResult[] {
  const output: EvaluatedSkillResult[] = [];

  for (const rotation of mixedRotations) {
    const override = efficiencyOverrides?.[`${className}.${rotation.name}`];
    const useOverride = override != null && override.length === rotation.components.length;

    const components: { result: EvaluatedSkillResult; weight: number }[] = [];
    let valid = true;
    for (let i = 0; i < rotation.components.length; i++) {
      const result = allSkillResults.get(rotation.components[i].skill);
      if (!result) {
        valid = false;
        break;
      }
      components.push({
        result,
        weight: useOverride ? override[i] : rotation.components[i].weight,
      });
    }
    if (!valid || components.length === 0) continue;

    output.push(
      aggregateWeighted(
        components,
        rotation.name,
        {
          description: rotation.description,
          ...(rotation.headline === false ? { headline: false } : {}),
        },
        true,
      ),
    );
  }

  return output;
}
