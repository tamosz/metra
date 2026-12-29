import { useMemo } from 'react';
import type { CharacterBuild } from '@metra/engine';
import { runSimulation } from '@engine/proposals/simulate.js';
import type { ScenarioResult } from '@engine/proposals/types.js';
import { allClassBases, computeBuildAtPowerLevel, discoveredData, gameData } from '../data/bundle.js';
import { isResultVisible, type SkillGroupId } from '../utils/skill-groups.js';
import { buildScenarios, resolveActiveScenario } from '../utils/scenario-builder.js';
import type { SimulationOptions } from './useSimulation.js';

export interface ScalingPoint {
  power: number;
  [classSkillKey: string]: number | string;
}

export interface ScalingLine {
  key: string;
  className: string;
  skillName: string;
}

export interface PowerScalingData {
  points: ScalingPoint[];
  lines: ScalingLine[];
  yDomain: [number, number];
}

const POWER_LEVELS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const SEP = ' \u2014 ';

export function usePowerScaling(options: {
  activeGroups: Set<SkillGroupId>;
  capEnabled: boolean;
  simOptions: SimulationOptions;
}): PowerScalingData {
  const { activeGroups, capEnabled, simOptions } = options;
  const { targetCount, elementModifiers, buffOverrides, kbConfig, efficiencyOverrides } = simOptions;

  return useMemo(() => {
    const { classNames, classDataMap } = discoveredData;
    const physicalClassSlugs = classNames.filter(
      (slug) => allClassBases.get(slug)?.category === 'physical',
    );
    const scenarios = buildScenarios({
      targetCount,
      elementModifiers,
      buffOverrides,
      kbConfig,
      efficiencyOverrides,
    });
    const config = { classes: physicalClassSlugs, scenarios };

    const allLevelResults: { level: number; results: ScenarioResult[] }[] = POWER_LEVELS.map((level) => {
      const scaledBuilds = new Map<string, CharacterBuild>();
      for (const slug of physicalClassSlugs) {
        const base = allClassBases.get(slug);
        if (base) scaledBuilds.set(slug, computeBuildAtPowerLevel(base, level / 100));
      }
      return { level, results: runSimulation(config, classDataMap, scaledBuilds, gameData) };
    });

    const fullResults = allLevelResults[allLevelResults.length - 1].results;
    const activeScenario = resolveActiveScenario(fullResults, targetCount ?? 1);

    const lineMap = new Map<string, ScalingLine>();
    for (const r of fullResults) {
      if (r.scenario !== activeScenario || !isResultVisible(r, activeGroups)) continue;
      const key = `${r.className}${SEP}${r.skillName}`;
      lineMap.set(key, { key, className: r.className, skillName: r.skillName });
    }

    let yMin = Infinity;
    let yMax = -Infinity;
    const points: ScalingPoint[] = allLevelResults.map(({ level, results }) => {
      const point: ScalingPoint = { power: level };
      for (const r of results) {
        if (r.scenario !== activeScenario) continue;
        const key = `${r.className}${SEP}${r.skillName}`;
        if (!lineMap.has(key)) continue;
        const val = capEnabled ? r.dps.dps : r.dps.uncappedDps;
        point[key] = val;
        if (val < yMin) yMin = val;
        if (val > yMax) yMax = val;
      }
      return point;
    });

    if (!isFinite(yMin) || !isFinite(yMax)) {
      yMin = 0;
      yMax = 1;
    }

    return { points, lines: Array.from(lineMap.values()), yDomain: [yMin, yMax] };
  }, [activeGroups, capEnabled, targetCount, elementModifiers, buffOverrides, kbConfig, efficiencyOverrides]);
}
