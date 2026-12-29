import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { runSimulation } from '@engine/proposals/simulate.js';
import { discoveredData, gameData } from '../data/bundle.js';
import { buildScenarios } from '../utils/scenario-builder.js';
import { breakdownKey, useBuffBreakdown } from './useBuffBreakdown.js';

function getBaselineResults(options: Parameters<typeof buildScenarios>[0] = {}) {
  const { classNames, classDataMap, builds } = discoveredData;
  return runSimulation(
    { classes: classNames, scenarios: buildScenarios(options) },
    classDataMap,
    builds,
    gameData,
  );
}

describe('useBuffBreakdown', () => {
  it('returns an empty map when disabled', () => {
    const results = getBaselineResults();
    const { result } = renderHook(() => useBuffBreakdown({}, results, false, true));
    expect(result.current.size).toBe(0);
  });

  it('decomposes DPS into base + SE + SI + Echo contributions', () => {
    const results = getBaselineResults();
    const { result } = renderHook(() => useBuffBreakdown({}, results, true, true));

    const hero = results.find((r) => r.className === 'Hero' && r.skillName === 'Brandish (Sword)')!;
    const entry = result.current.get(breakdownKey(hero.className, hero.skillName, hero.scenario));
    expect(entry).toBeDefined();
    expect(entry!.seContribution).toBeGreaterThan(0);
    expect(entry!.echoContribution).toBeGreaterThan(0);
    expect(
      entry!.baseDps + entry!.seContribution + entry!.siContribution + entry!.echoContribution,
    ).toBeCloseTo(hero.dps.dps, 4);
  });

  it('sets contribution to 0 for buffs already overridden off', () => {
    const options = { buffOverrides: { sharpEyes: false } };
    const results = getBaselineResults(options);
    const { result } = renderHook(() => useBuffBreakdown(options, results, true, true));

    const hero = results.find((r) => r.className === 'Hero' && r.skillName === 'Brandish (Sword)')!;
    const entry = result.current.get(breakdownKey(hero.className, hero.skillName, hero.scenario));
    expect(entry).toBeDefined();
    expect(entry!.seContribution).toBe(0);
    expect(entry!.echoContribution).toBeGreaterThan(0);
  });
});
