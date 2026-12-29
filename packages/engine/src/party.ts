import { calculateSkillDps } from './dps.js';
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
  GameData,
  SkillEntry,
} from './types.js';

export interface PartyMember {
  className: string;
}

export interface Party {
  name: string;
  members: PartyMember[];
}

export interface PartyBuffState {
  sharpEyes: boolean;
  speedInfusion: boolean;
}

export interface PartySimulationOptions {
  elementModifiers?: Record<string, number>;
  targetCount?: number;
  kbConfig?: { bossAttackInterval: number; bossAccuracy: number };
  capEnabled?: boolean;
}

export interface PartyMemberResult {
  className: string;
  skillName: string;
  dps: number;
  soloBaseline: number;
  buffContribution: number;
}

export interface PartySimulationResult {
  party: Party;
  totalDps: number;
  members: PartyMemberResult[];
  activeBuffs: PartyBuffState;
}

export const SE_PROVIDERS = new Set(['bowmaster', 'marksman']);
export const SI_PROVIDERS = new Set(['bucc']);

export function resolvePartyBuffs(members: PartyMember[]): PartyBuffState {
  let sharpEyes = false;
  let speedInfusion = false;

  for (const member of members) {
    if (SE_PROVIDERS.has(member.className)) sharpEyes = true;
    if (SI_PROVIDERS.has(member.className)) speedInfusion = true;
  }

  return { sharpEyes, speedInfusion };
}

interface CandidateSkill {
  skillName: string;
  dps: number;
  isHeadline: boolean;
  isHidden: boolean;
}

function pickBestCandidate(candidates: CandidateSkill[]): CandidateSkill | null {
  if (candidates.length === 0) return null;
  const headlineVisible = candidates.filter((c) => !c.isHidden && c.isHeadline);
  const visible = headlineVisible.length > 0
    ? headlineVisible
    : candidates.filter((c) => !c.isHidden);
  const pool = visible.length > 0 ? visible : candidates;
  return pool.reduce((best, row) => (row.dps > best.dps ? row : best));
}

function computeTargetFactor(effectiveTargets: number, bounceDecay?: number): number {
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

function buildCandidates(
  build: CharacterBuild,
  classData: ClassSkillData,
  gameData: GameData,
  options?: PartySimulationOptions,
): CandidateSkill[] {
  const kbConfig = options?.kbConfig;
  const kbActive = kbConfig != null && kbConfig.bossAttackInterval > 0;
  let kbProbability = 0;

  if (kbActive) {
    const isThief = (classData.shadowShifterRate ?? 0) > 0;
    const avoidability = computeAvoidability(build, gameData.mwData, build.equipmentAvoid ?? 0);
    const dodgeChance = calculateDodgeChance(
      avoidability,
      kbConfig.bossAccuracy,
      isThief ? { minDodge: 0.05, maxDodge: 0.95 } : undefined,
    );
    kbProbability = calculateKnockbackProbability(
      dodgeChance,
      classData.stanceRate ?? 0,
      classData.shadowShifterRate ?? 0,
    );
  }

  const useUncapped = options?.capEnabled === false;
  const targetCount = options?.targetCount ?? 1;

  const skillDpsByName = new Map<string, number>();
  const visibleEntries: { skill: SkillEntry; skillName: string; dps: number }[] = [];

  for (const skill of classData.skills) {
    const { modifier: elementModifier, selectedElement } = resolveElementModifier(
      skill,
      options?.elementModifiers,
    );
    const dpsResult = calculateSkillDps(build, classData, skill, gameData, elementModifier);
    let dps = useUncapped ? dpsResult.uncappedDps : dpsResult.dps;

    if (targetCount > 1) {
      const effectiveTargets = Math.min(skill.maxTargets ?? 1, targetCount);
      if (effectiveTargets > 1) {
        dps *= computeTargetFactor(effectiveTargets, skill.bounceDecay);
      }
    }

    if (kbActive) {
      const recoveryTime = getKnockbackRecovery(skill, dpsResult.attackTime);
      dps *= calculateKnockbackUptime(kbProbability, kbConfig.bossAttackInterval, recoveryTime);
    }

    const resolvedName =
      selectedElement && skill.nameTemplate
        ? skill.nameTemplate.replace('{element}', selectedElement)
        : skill.name;

    skillDpsByName.set(skill.name, dps);
    if (!skill.hidden) {
      visibleEntries.push({ skill, skillName: resolvedName, dps });
    }
  }

  // Resolve element variant groups: highest-DPS variant survives as headline
  const afterVariants: { skill: SkillEntry; skillName: string; dps: number; forcedHeadline?: boolean }[] = [];
  const variantGroups = new Map<string, { skill: SkillEntry; skillName: string; dps: number }[]>();
  for (const entry of visibleEntries) {
    const group = entry.skill.elementVariantGroup;
    if (group) {
      const list = variantGroups.get(group);
      if (list) list.push(entry);
      else variantGroups.set(group, [entry]);
    } else {
      afterVariants.push(entry);
    }
  }
  for (const entries of variantGroups.values()) {
    const winner = entries.reduce((best, entry) => (entry.dps > best.dps ? entry : best));
    afterVariants.push({ ...winner, forcedHeadline: true });
  }

  // Aggregate combo groups
  const candidates: CandidateSkill[] = [];
  const comboGroups = new Map<string, { totalDps: number; isHeadline: boolean }>();

  for (const entry of afterVariants) {
    const group = entry.skill.comboGroup;
    const isHeadline = entry.forcedHeadline ? true : entry.skill.headline !== false;
    if (group) {
      const existing = comboGroups.get(group);
      if (existing) {
        existing.totalDps += entry.dps;
        existing.isHeadline = existing.isHeadline || isHeadline;
      } else {
        comboGroups.set(group, { totalDps: entry.dps, isHeadline });
      }
    } else {
      candidates.push({
        skillName: entry.skillName,
        dps: entry.dps,
        isHidden: false,
        isHeadline,
      });
    }
  }

  for (const [groupName, { totalDps, isHeadline }] of comboGroups) {
    candidates.push({
      skillName: groupName,
      dps: totalDps,
      isHidden: false,
      isHeadline,
    });
  }

  // Evaluate mixed rotations from adjusted skill DPS values
  if (classData.mixedRotations) {
    for (const rotation of classData.mixedRotations) {
      let valid = true;
      let weightedDps = 0;
      for (const component of rotation.components) {
        const componentDps = skillDpsByName.get(component.skill);
        if (componentDps == null) {
          valid = false;
          break;
        }
        weightedDps += componentDps * component.weight;
      }
      if (valid && rotation.components.length > 0) {
        candidates.push({
          skillName: rotation.name,
          dps: weightedDps,
          isHidden: false,
          isHeadline: rotation.headline !== false,
        });
      }
    }
  }

  return candidates;
}

function applyPartyBuffs(build: CharacterBuild, buffs: PartyBuffState): CharacterBuild {
  return { ...build, sharpEyes: buffs.sharpEyes, speedInfusion: buffs.speedInfusion };
}

export function evaluateMemberBestSkill(
  className: string,
  classDataMap: Map<string, ClassSkillData>,
  gearTemplates: Map<string, CharacterBuild>,
  gameData: GameData,
  buffs: PartyBuffState,
  options?: PartySimulationOptions,
): { skillName: string; dps: number } | null {
  const classData = classDataMap.get(className);
  const baseBuild = gearTemplates.get(className);
  if (!classData || !baseBuild) return null;

  const build = applyPartyBuffs(baseBuild, buffs);
  const candidates = buildCandidates(build, classData, gameData, options);
  const best = pickBestCandidate(candidates);
  if (!best) return null;

  return { skillName: best.skillName, dps: best.dps };
}

export function getSelfBuffs(className: string): PartyBuffState {
  return {
    sharpEyes: SE_PROVIDERS.has(className),
    speedInfusion: SI_PROVIDERS.has(className),
  };
}

export function simulateParty(
  party: Party,
  classDataMap: Map<string, ClassSkillData>,
  gearTemplates: Map<string, CharacterBuild>,
  gameData: GameData,
  options?: PartySimulationOptions,
): PartySimulationResult {
  const activeBuffs = resolvePartyBuffs(party.members);
  const members: PartyMemberResult[] = [];

  for (const member of party.members) {
    const sim = evaluateMemberBestSkill(
      member.className,
      classDataMap,
      gearTemplates,
      gameData,
      activeBuffs,
      options,
    );
    const solo = evaluateMemberBestSkill(
      member.className,
      classDataMap,
      gearTemplates,
      gameData,
      getSelfBuffs(member.className),
      options,
    );
    members.push({
      className: member.className,
      skillName: sim?.skillName ?? 'Unknown',
      dps: sim?.dps ?? 0,
      soloBaseline: solo?.dps ?? 0,
      buffContribution: 0,
    });
  }

  const totalDps = members.reduce((sum, m) => sum + m.dps, 0);
  return { party, totalDps, members, activeBuffs };
}

export function computeBuffAttribution(
  party: Party,
  classDataMap: Map<string, ClassSkillData>,
  gearTemplates: Map<string, CharacterBuild>,
  gameData: GameData,
  options?: PartySimulationOptions,
): PartySimulationResult {
  const fullResult = simulateParty(party, classDataMap, gearTemplates, gameData, options);

  // Buff attribution: for each member, simulate without them and measure total DPS loss
  for (let i = 0; i < party.members.length; i++) {
    const withoutMembers = party.members.filter((_, j) => j !== i);
    const withoutResult = simulateParty(
      { name: party.name, members: withoutMembers },
      classDataMap,
      gearTemplates,
      gameData,
      options,
    );
    const dpsLoss = fullResult.totalDps - withoutResult.totalDps;
    fullResult.members[i].buffContribution = Math.max(0, dpsLoss - fullResult.members[i].dps);
  }

  return fullResult;
}
