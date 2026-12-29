import type { ScenarioConfig, ScenarioResult } from '@engine/proposals/types.js';
import type { SimulationOptions } from '../hooks/useSimulation.js';

export function resolveActiveScenario(results: ScenarioResult[], targetCount: number): string | undefined {
  return targetCount > 1
    ? results.find((r) => r.scenario.startsWith('Training'))?.scenario
    : results[0]?.scenario;
}

export function buildScenarios(
  options: SimulationOptions,
  extraOverrides?: Record<string, unknown>,
): ScenarioConfig[] {
  const { targetCount, elementModifiers, buffOverrides, kbConfig, efficiencyOverrides } = options;
  const mergedOverrides = extraOverrides
    ? { ...buffOverrides, ...extraOverrides }
    : buffOverrides && Object.keys(buffOverrides).length > 0
      ? { ...buffOverrides }
      : undefined;

  const common: Partial<ScenarioConfig> = {};
  if (mergedOverrides) common.overrides = mergedOverrides;
  if (elementModifiers && Object.keys(elementModifiers).length > 0) common.elementModifiers = { ...elementModifiers };
  if (kbConfig) {
    common.bossAttackInterval = kbConfig.bossAttackInterval;
    common.bossAccuracy = kbConfig.bossAccuracy;
  }
  if (efficiencyOverrides && Object.keys(efficiencyOverrides).length > 0) {
    common.efficiencyOverrides = { ...efficiencyOverrides };
  }

  const scenarios: ScenarioConfig[] = [{ name: 'Baseline', ...common }];
  if (targetCount != null && targetCount > 1) {
    scenarios.push({ name: `Training (${targetCount} mobs)`, targetCount, ...common });
  }
  return scenarios;
}
