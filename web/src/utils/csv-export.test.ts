import { describe, it, expect } from 'vitest';
import type { ScenarioResult } from '@engine/proposals/types.js';
import { formatRankingsCsv } from './csv-export.js';

function makeRow(
  className: string,
  skillName: string,
  dps: number,
  uncappedDps: number,
  overrides?: Partial<ScenarioResult['dps']>,
): ScenarioResult {
  return {
    className,
    skillName,
    scenario: 'Buffed',
    dps: {
      skillName,
      attackTime: 0.63,
      damageRange: { min: 10000, max: 20000, average: 15000 },
      skillDamagePercent: 494,
      critDamagePercent: 760,
      adjustedRangeNormal: 15000,
      adjustedRangeCrit: 14500,
      averageDamage: dps * 0.63,
      dps,
      uncappedDps,
      capLossPercent: uncappedDps > 0 ? ((uncappedDps - dps) / uncappedDps) * 100 : 0,
      totalCritRate: 0.15,
      hitCount: 2,
      hasShadowPartner: false,
      ...overrides,
    },
  };
}

describe('formatRankingsCsv', () => {
  it('formats headers and rows sorted by capped DPS descending', () => {
    const rows = [
      makeRow('Hero', 'Brandish (Sword)', 240000, 250000),
      makeRow('Night Lord', 'Triple Throw', 300000, 305000),
    ];

    const csv = formatRankingsCsv(rows, true);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('Rank,Class,Skill,DPS,Uncapped DPS,Cap Loss %,Attack Time (s),Crit Rate %');
    expect(lines[1]).toBe('1,Night Lord,Triple Throw,300000,305000,1.64,0.63,15.0');
    expect(lines[2]).toBe('2,Hero,Brandish (Sword),240000,250000,4.00,0.63,15.0');
  });

  it('sorts by uncapped DPS when capEnabled is false', () => {
    const rows = [
      makeRow('Paladin', 'Blast (Holy, Sword)', 210000, 320000),
      makeRow('Night Lord', 'Triple Throw', 300000, 305000),
    ];

    const csv = formatRankingsCsv(rows, false);
    const lines = csv.split('\n');
    expect(lines[1]).toContain('1,Paladin,');
    expect(lines[2]).toContain('2,Night Lord,');
  });

  it('escapes commas and double quotes per RFC 4180', () => {
    const rows = [
      makeRow('Paladin', 'Blast (Holy, "Test")', 210000, 210000),
    ];

    const csv = formatRankingsCsv(rows, true);
    const lines = csv.split('\n');
    expect(lines[1]).toBe('1,Paladin,"Blast (Holy, ""Test"")",210000,210000,0.00,0.63,15.0');
  });
});
