import type { ClassSkillData, GameData } from '@metra/engine';
import { applyProposal } from './apply.js';
import { runSimulation, type SimulationConfig, type GearTemplateMap } from './simulate.js';
import type { Proposal, ComparisonResult, DeltaEntry, ScenarioResult } from './types.js';

export function compareProposal(
  proposal: Proposal,
  config: SimulationConfig,
  classDataMap: Map<string, ClassSkillData>,
  gearTemplates: GearTemplateMap,
  gameData: GameData,
): ComparisonResult {
  const before = runSimulation(config, classDataMap, gearTemplates, gameData);
  const modifiedClassData = applyProposal(classDataMap, proposal);
  const after = runSimulation(config, modifiedClassData, gearTemplates, gameData);
  return { proposal, before, after, deltas: computeDeltas(before, after) };
}

function scenarioKey(r: ScenarioResult): string {
  return `${r.scenario}\0${r.className}\0${r.comparisonKey ?? r.skillName}`;
}

export function computeDeltas(before: ScenarioResult[], after: ScenarioResult[]): DeltaEntry[] {
  const afterMap = new Map(after.map((r) => [scenarioKey(r), r]));
  const beforeMap = new Map(before.map((r) => [scenarioKey(r), r]));
  const beforeRanks = computeRanks(before);
  const afterRanks = computeRanks(after);
  const deltas: DeltaEntry[] = [];

  for (const b of before) {
    const key = scenarioKey(b);
    const a = afterMap.get(key);
    const beforeDps = b.dps.dps;
    const afterDps = a ? a.dps.dps : beforeDps;
    const change = afterDps - beforeDps;
    const uncappedBefore = b.dps.uncappedDps;
    const uncappedAfter = a ? a.dps.uncappedDps : uncappedBefore;
    const uncappedChange = uncappedAfter - uncappedBefore;
    deltas.push({
      className: b.className,
      skillName: b.skillName,
      scenario: b.scenario,
      before: beforeDps,
      after: afterDps,
      change,
      changePercent: beforeDps === 0 ? 0 : (change / beforeDps) * 100,
      uncappedBefore,
      uncappedAfter,
      uncappedChange,
      uncappedChangePercent: uncappedBefore === 0 ? 0 : (uncappedChange / uncappedBefore) * 100,
      rankBefore: beforeRanks.get(key),
      rankAfter: afterRanks.get(key),
    });
  }

  for (const a of after) {
    const key = scenarioKey(a);
    if (beforeMap.has(key)) continue;
    deltas.push({
      className: a.className,
      skillName: a.skillName,
      scenario: a.scenario,
      before: 0,
      after: a.dps.dps,
      change: a.dps.dps,
      changePercent: 0,
      uncappedBefore: 0,
      uncappedAfter: a.dps.uncappedDps,
      uncappedChange: a.dps.uncappedDps,
      uncappedChangePercent: 0,
      rankBefore: undefined,
      rankAfter: afterRanks.get(key),
    });
  }

  return deltas;
}

function computeRanks(results: ScenarioResult[]): Map<string, number> {
  const groups = new Map<string, ScenarioResult[]>();
  for (const r of results) {
    const group = groups.get(r.scenario);
    if (group) group.push(r);
    else groups.set(r.scenario, [r]);
  }
  const ranks = new Map<string, number>();
  for (const group of groups.values()) {
    const sorted = [...group].sort((a, b) => b.dps.dps - a.dps.dps);
    for (let i = 0; i < sorted.length; i++) ranks.set(scenarioKey(sorted[i]), i + 1);
  }
  return ranks;
}
