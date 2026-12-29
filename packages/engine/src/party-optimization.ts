import type { ClassSkillData, CharacterBuild, GameData } from './types.js';
import {
  evaluateMemberBestSkill, getSelfBuffs, SE_PROVIDERS, SI_PROVIDERS,
  type PartyBuffState, type PartySimulationOptions, type PartySimulationResult,
} from './party.js';

export interface OptimizationConstraints {
  required?: string[];
  excluded?: string[];
  maxDuplicates?: number;
}

export interface OptimizationResult {
  optimal: PartySimulationResult;
  topParties: PartySimulationResult[];
}

function combinationsWithRepetition(items: string[], k: number): string[][] {
  const results: string[][] = [];
  function generate(start: number, current: string[]) {
    if (current.length === k) {
      results.push([...current]);
      return;
    }
    for (let i = start; i < items.length; i++) {
      current.push(items[i]);
      generate(i, current);
      current.pop();
    }
  }
  generate(0, []);
  return results;
}

const BUFF_STATES: readonly PartyBuffState[] = [
  { sharpEyes: false, speedInfusion: false },
  { sharpEyes: true, speedInfusion: false },
  { sharpEyes: false, speedInfusion: true },
  { sharpEyes: true, speedInfusion: true },
];

export function findOptimalParty(
  classDataMap: Map<string, ClassSkillData>,
  gearTemplates: Map<string, CharacterBuild>,
  gameData: GameData,
  partySize: number = 6,
  constraints?: OptimizationConstraints,
  topN: number = 10,
  options?: PartySimulationOptions,
): OptimizationResult {
  let availableClasses = [...classDataMap.keys()].filter((c) => gearTemplates.has(c));
  if (constraints?.excluded) {
    const excluded = new Set(constraints.excluded);
    availableClasses = availableClasses.filter((c) => !excluded.has(c));
  }

  const required = constraints?.required ?? [];
  const comboSize = partySize - required.length;
  if (comboSize < 0) {
    throw new Error(`Required classes (${required.length}) exceed party size (${partySize})`);
  }

  let combos = combinationsWithRepetition(availableClasses, comboSize);
  if (constraints?.maxDuplicates !== undefined) {
    const max = constraints.maxDuplicates;
    combos = combos.filter((combo) => {
      const counts = new Map<string, number>();
      for (const c of [...required, ...combo]) {
        const n = (counts.get(c) ?? 0) + 1;
        if (n > max) return false;
        counts.set(c, n);
      }
      return true;
    });
  }
  if (combos.length === 0) {
    throw new Error('No valid party compositions found with the given constraints');
  }

  // Precompute all 4 (SE, SI) buff states and solo baselines once per class.
  const uniqueClasses = new Set<string>([...availableClasses, ...required]);
  const buffTable = new Map<string, { skillName: string; dps: number }[]>();
  const soloTable = new Map<string, number>();
  for (const className of uniqueClasses) {
    const entries = BUFF_STATES.map((buffs) =>
      evaluateMemberBestSkill(className, classDataMap, gearTemplates, gameData, buffs, options) ??
      { skillName: 'Unknown', dps: 0 },
    );
    buffTable.set(className, entries);
    const selfBuffs = getSelfBuffs(className);
    soloTable.set(className, entries[(selfBuffs.sharpEyes ? 1 : 0) | (selfBuffs.speedInfusion ? 2 : 0)].dps);
  }

  const results: PartySimulationResult[] = combos.map((combo) => {
    const memberNames = required.length > 0 ? [...required, ...combo] : combo;
    let sharpEyes = false;
    let speedInfusion = false;
    for (const c of memberNames) {
      if (SE_PROVIDERS.has(c)) sharpEyes = true;
      if (SI_PROVIDERS.has(c)) speedInfusion = true;
    }
    const buffIndex = (sharpEyes ? 1 : 0) | (speedInfusion ? 2 : 0);
    let totalDps = 0;
    const members = memberNames.map((className) => {
      const entry = buffTable.get(className)?.[buffIndex] ?? { skillName: 'Unknown', dps: 0 };
      totalDps += entry.dps;
      return {
        className,
        skillName: entry.skillName,
        dps: entry.dps,
        soloBaseline: soloTable.get(className) ?? 0,
        buffContribution: 0,
      };
    });
    return {
      party: { name: '', members: memberNames.map((className) => ({ className })) },
      totalDps,
      members,
      activeBuffs: BUFF_STATES[buffIndex],
    };
  });

  results.sort((a, b) => b.totalDps - a.totalDps);
  return { optimal: results[0], topParties: results.slice(0, topN) };
}
