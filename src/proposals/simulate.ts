import {
  evaluateClassSkills,
  scaleDpsResult,
  targetCountFactor,
  type ClassSkillData,
  type CharacterBuild,
  type GameData,
} from '@metra/engine';
import type { ScenarioConfig, ScenarioResult } from './types.js';

export { scaleDpsResult, targetCountFactor };

/** Fallback scenario when none is provided: fully buffed, no overrides. */
const FALLBACK_SCENARIO: ScenarioConfig[] = [{ name: 'Buffed' }];

/** Configuration for which classes to simulate. */
export interface SimulationConfig {
  /** Class names to include (lowercase keys matching classDataMap). */
  classes: string[];
  /** Scenarios to evaluate. Defaults to a single "Buffed" scenario with no overrides. */
  scenarios?: ScenarioConfig[];
}

/** Map of className → CharacterBuild. */
export type GearTemplateMap = Map<string, CharacterBuild>;

/**
 * Run a simulation across all classes × skills × scenarios.
 * Returns a ScenarioResult for each combination.
 */
export function runSimulation(
  config: SimulationConfig,
  classDataMap: Map<string, ClassSkillData>,
  gearTemplates: GearTemplateMap,
  gameData: GameData,
): ScenarioResult[] {
  const scenarios = config.scenarios ?? FALLBACK_SCENARIO;
  const results: ScenarioResult[] = [];

  for (const scenario of scenarios) {
    for (const className of config.classes) {
      const classData = classDataMap.get(className);
      if (!classData) {
        throw new Error(
          `Class "${className}" not found in classDataMap. Available: ${[...classDataMap.keys()].join(', ')}`,
        );
      }

      const build = gearTemplates.get(className);
      if (!build) {
        throw new Error(
          `Build for "${className}" not found. Available: ${[...gearTemplates.keys()].join(', ')}`,
        );
      }

      const effectiveBuild = scenario.overrides ? { ...build, ...scenario.overrides } : build;
      const evaluated = evaluateClassSkills(effectiveBuild, classData, gameData, {
        pdr: scenario.pdr,
        targetCount: scenario.targetCount,
        elementModifiers: scenario.elementModifiers,
        bossAttackInterval: scenario.bossAttackInterval,
        bossAccuracy: scenario.bossAccuracy,
        efficiencyOverrides: scenario.efficiencyOverrides,
      });

      for (const entry of evaluated) {
        results.push({
          className: classData.className,
          scenario: scenario.name,
          ...entry,
        });
      }
    }
  }

  return results;
}
