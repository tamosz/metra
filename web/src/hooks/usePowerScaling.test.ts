import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { DEFAULT_SKILL_GROUPS } from '../utils/skill-groups.js';
import { usePowerScaling } from './usePowerScaling.js';

describe('usePowerScaling', () => {
  it('generates 10 scaling points (10% to 100%) for physical classes only', () => {
    const activeGroups = new Set(DEFAULT_SKILL_GROUPS);
    const { result } = renderHook(() =>
      usePowerScaling({ activeGroups, capEnabled: true, simOptions: {} }),
    );

    expect(result.current.points.map((p) => p.power)).toEqual([
      10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    ]);
    expect(result.current.lines.length).toBeGreaterThan(0);
    expect(result.current.lines.some((l) => l.className === 'Hero')).toBe(true);
    expect(result.current.lines.some((l) => l.className === 'Bishop')).toBe(false);
    expect(result.current.lines.some((l) => l.className === 'Archmage I/L')).toBe(false);
    expect(result.current.yDomain[1]).toBeGreaterThan(result.current.yDomain[0]);
  });

  it('uses uncapped DPS when capEnabled is false', () => {
    const activeGroups = new Set(DEFAULT_SKILL_GROUPS);
    const capped = renderHook(() =>
      usePowerScaling({ activeGroups, capEnabled: true, simOptions: {} }),
    );
    const uncapped = renderHook(() =>
      usePowerScaling({ activeGroups, capEnabled: false, simOptions: {} }),
    );

    expect(uncapped.result.current.yDomain[1]).toBeGreaterThanOrEqual(
      capped.result.current.yDomain[1],
    );
  });
});
