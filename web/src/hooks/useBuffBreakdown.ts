import { useMemo } from 'react';
import { runSimulation } from '@engine/proposals/simulate.js';
import type { ScenarioResult } from '@engine/proposals/types.js';
import { discoveredData, gameData } from '../data/bundle.js';
import type { SimulationOptions } from './useSimulation.js';
import { buildScenarios } from '../utils/scenario-builder.js';

export interface BuffBreakdown {
  baseDps: number;
  seContribution: number;
  siContribution: number;
  echoContribution: number;
}

export type BuffBreakdownMap = Map<string, BuffBreakdown>;

const BUFF_KEYS = ['sharpEyes', 'speedInfusion', 'echoActive'] as const;

export function breakdownKey(className: string, skillName: string, scenario: string): string {
  return `${className}|${skillName}|${scenario}`;
}

export function useBuffBreakdown(
  options: SimulationOptions,
  fullResults: ScenarioResult[],
  enabled: boolean,
  capEnabled: boolean,
): BuffBreakdownMap {
  return useMemo(() => {
    const map: BuffBreakdownMap = new Map();
    if (!enabled || fullResults.length === 0) return map;

    const { classNames, classDataMap, builds } = discoveredData;
    const getDps = (r: ScenarioResult) => (capEnabled ? r.dps.dps : r.dps.uncappedDps);
    const buffOverrides = options.buffOverrides;

    const withoutMaps = BUFF_KEYS.map((buffKey) => {
      if (buffOverrides && buffKey in buffOverrides) return null;
      const scenarios = buildScenarios(options, { [buffKey]: false });
      const results = runSimulation({ classes: classNames, scenarios }, classDataMap, builds, gameData);
      const dpsMap = new Map<string, number>();
      for (const r of results) dpsMap.set(breakdownKey(r.className, r.skillName, r.scenario), getDps(r));
      return dpsMap;
    });

    for (const r of fullResults) {
      const key = breakdownKey(r.className, r.skillName, r.scenario);
      const fullDps = getDps(r);
      const [seContribution, siContribution, echoContribution] = withoutMaps.map((m) =>
        m ? fullDps - (m.get(key) ?? fullDps) : 0,
      );
      map.set(key, {
        baseDps: fullDps - seContribution - siContribution - echoContribution,
        seContribution,
        siContribution,
        echoContribution,
      });
    }

    return map;
  }, [options, fullResults, enabled, capEnabled]);
}
