import { calculateBuildDps, type SkillDpsRow } from './build-dps.js';
import type {
  CharacterBuild,
  ClassSkillData,
  GameData,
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

function buildCandidates(
  skills: SkillDpsRow[],
  aggregated: SkillDpsRow[],
  classData: ClassSkillData,
): CandidateSkill[] {
  const skillByName = new Map(classData.skills.map((s) => [s.name, s]));
  const hiddenGroups = new Set<string>();
  const headlineGroups = new Set<string>();

  for (const skill of classData.skills) {
    if (skill.comboGroup) {
      if (skill.hidden) hiddenGroups.add(skill.comboGroup);
      if (skill.headline !== false) headlineGroups.add(skill.comboGroup);
    }
  }

  const candidates: CandidateSkill[] = aggregated.map((row) => {
    if (row.comboGroup) {
      return {
        skillName: row.skillName,
        dps: row.dps,
        isHidden: hiddenGroups.has(row.comboGroup),
        isHeadline: headlineGroups.has(row.comboGroup),
      };
    }
    const meta = skillByName.get(row.skillName);
    return {
      skillName: row.skillName,
      dps: row.dps,
      isHidden: meta?.hidden === true,
      isHeadline: meta?.headline !== false,
    };
  });

  if (classData.mixedRotations) {
    const skillDpsByName = new Map(skills.map((s) => [s.skillName, s.dps]));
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
): { skillName: string; dps: number } | null {
  const classData = classDataMap.get(className);
  const baseBuild = gearTemplates.get(className);
  if (!classData || !baseBuild) return null;

  const build = applyPartyBuffs(baseBuild, buffs);
  const result = calculateBuildDps(build, classData, gameData);
  const candidates = buildCandidates(result.skills, result.aggregated, classData);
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
    );
    const solo = evaluateMemberBestSkill(
      member.className,
      classDataMap,
      gearTemplates,
      gameData,
      getSelfBuffs(member.className),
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
): PartySimulationResult {
  const fullResult = simulateParty(party, classDataMap, gearTemplates, gameData);

  // Buff attribution: for each member, simulate without them and measure total DPS loss
  for (let i = 0; i < party.members.length; i++) {
    const withoutMembers = party.members.filter((_, j) => j !== i);
    const withoutResult = simulateParty(
      { name: party.name, members: withoutMembers },
      classDataMap,
      gearTemplates,
      gameData,
    );
    const dpsLoss = fullResult.totalDps - withoutResult.totalDps;
    fullResult.members[i].buffContribution = Math.max(0, dpsLoss - fullResult.members[i].dps);
  }

  return fullResult;
}
