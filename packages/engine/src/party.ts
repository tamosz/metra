import { evaluateClassSkills, type EvaluatedSkillResult } from './evaluate.js';
import type { CharacterBuild, ClassSkillData, GameData } from './types.js';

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

function pickBestCandidate(candidates: EvaluatedSkillResult[], useUncapped: boolean): EvaluatedSkillResult | null {
  if (candidates.length === 0) return null;
  const headline = candidates.filter((c) => c.headline !== false);
  const pool = headline.length > 0 ? headline : candidates;
  const score = (c: EvaluatedSkillResult) => (useUncapped ? c.dps.uncappedDps : c.dps.dps);
  return pool.reduce((best, row) => (score(row) > score(best) ? row : best));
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

  const useUncapped = options?.capEnabled === false;
  const build: CharacterBuild = {
    ...baseBuild,
    sharpEyes: buffs.sharpEyes,
    speedInfusion: buffs.speedInfusion,
  };
  const candidates = evaluateClassSkills(build, classData, gameData, {
    elementModifiers: options?.elementModifiers,
    targetCount: options?.targetCount,
    bossAttackInterval: options?.kbConfig?.bossAttackInterval,
    bossAccuracy: options?.kbConfig?.bossAccuracy,
    useUncappedForSelection: useUncapped,
  });

  const best = pickBestCandidate(candidates, useUncapped);
  if (!best) return null;

  return { skillName: best.skillName, dps: useUncapped ? best.dps.uncappedDps : best.dps.dps };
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
  const members: PartyMemberResult[] = party.members.map((member) => {
    const sim = evaluateMemberBestSkill(member.className, classDataMap, gearTemplates, gameData, activeBuffs, options);
    const solo = evaluateMemberBestSkill(member.className, classDataMap, gearTemplates, gameData, getSelfBuffs(member.className), options);
    return {
      className: member.className,
      skillName: sim?.skillName ?? 'Unknown',
      dps: sim?.dps ?? 0,
      soloBaseline: solo?.dps ?? 0,
      buffContribution: 0,
    };
  });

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
