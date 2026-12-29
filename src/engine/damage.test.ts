import { describe, it, expect } from 'vitest';
import {
  calculateDamageRange,
  calculateThrowingStarRange,
  calculateMagicDamageRange,
  calculateAdjustedRange,
  calculateRangeCap,
  getWeaponMultiplier,
  TMA_CAP,
} from '@metra/engine';
import { loadWeapons } from '../data/loader.js';

describe('getWeaponMultiplier', () => {
  it('returns correct multiplier for 2H Sword', () => {
    const weapons = loadWeapons();
    expect(getWeaponMultiplier(weapons, '2H Sword')).toBe(4.6);
  });

  it('returns slash multiplier by default', () => {
    const weapons = loadWeapons();
    expect(getWeaponMultiplier(weapons, 'Spear')).toBe(3.0);
    expect(getWeaponMultiplier(weapons, 'Polearm')).toBe(5.0);
  });

  it('returns stab multiplier when attackType is stab', () => {
    const weapons = loadWeapons();
    expect(getWeaponMultiplier(weapons, 'Spear', 'stab')).toBe(5.0);
    expect(getWeaponMultiplier(weapons, 'Polearm', 'stab')).toBe(3.0);
  });

  it('slash and stab are equal for swords', () => {
    const weapons = loadWeapons();
    expect(getWeaponMultiplier(weapons, '2H Sword', 'slash')).toBe(4.6);
    expect(getWeaponMultiplier(weapons, '2H Sword', 'stab')).toBe(4.6);
  });

  it('computes weighted average with attackRatio (BW 3:2 swing/stab)', () => {
    const weapons = loadWeapons();
    const ratio = { slash: 0.6, stab: 0.4 };
    expect(getWeaponMultiplier(weapons, '2H BW', 'slash', ratio)).toBeCloseTo(4.24);
  });

  it('weighted average is identity when slash=stab (swords)', () => {
    const weapons = loadWeapons();
    const ratio = { slash: 0.6, stab: 0.4 };
    expect(getWeaponMultiplier(weapons, '2H Sword', 'slash', ratio)).toBeCloseTo(4.6);
  });
});

describe('calculateDamageRange', () => {
  it('computes Hero High tier range (2H Sword)', () => {
    const range = calculateDamageRange(1272, 127, 4.6, 0.6, 326);
    expect(range.max).toBe(19488);
    expect(range.min).toBe(10714);
    expect(range.average).toBe(15101);
  });

  it('computes Hero Low tier range (2H Sword)', () => {
    const range = calculateDamageRange(865, 107, 4.6, 0.6, 247);
    expect(range.max).toBe(10092);
    expect(range.min).toBe(5571);
    expect(range.average).toBe(7831.5);
  });

  it('matches Dark Knight range calculator values', () => {
    const range = calculateDamageRange(1272, 127, 5.0, 0.8, 315);
    expect(range.min).toBe(14824);
    expect(range.max).toBe(20434);
  });
});

describe('calculateThrowingStarRange', () => {
  it('computes Night Lord throwing star range correctly', () => {
    const range = calculateThrowingStarRange(1000, 300);
    expect(range.max).toBe(15000);
    expect(range.min).toBe(7500);
    expect(range.average).toBe(11250);
  });

  it('floors fractional results', () => {
    const range = calculateThrowingStarRange(777, 213);
    expect(range.max).toBe(8275);
    expect(range.min).toBe(4137);
  });
});

describe('calculateMagicDamageRange', () => {
  it('computes Archmage I/L High tier range (TMA=1656, INT=1348)', () => {
    const range = calculateMagicDamageRange(1656, 1348, 0.6, 1.4, 1.25);
    expect(range.max).toBe(268);
    expect(range.min).toBe(223);
    expect(range.average).toBe(245.5);
  });

  it('computes Archmage I/L Low tier range (TMA=1086, INT=900)', () => {
    const range = calculateMagicDamageRange(1086, 900, 0.6, 1.4, 1.25);
    expect(range.max).toBe(140);
    expect(range.min).toBe(110);
    expect(range.average).toBe(125);
  });

  it('computes Bishop range (no spell/weapon amp)', () => {
    const range = calculateMagicDamageRange(1656, 1348, 0.6, 1, 1);
    const rangeWithAmp = calculateMagicDamageRange(1656, 1348, 0.6, 1.4, 1.25);
    expect(range.max).toBeLessThan(rangeWithAmp.max);
    expect(range.max).toBe(Math.floor(((1656*1656/1000 + 1656)/30 + 1348/200) * 1));
  });

  it('floors fractional results', () => {
    const range = calculateMagicDamageRange(1000, 800, 0.6, 1.4, 1.25);
    expect(range.max).toBe(Math.floor(((1000000/1000 + 1000)/30 + 800/200) * 1.75));
    expect(range.min).toBe(Math.floor(((1000000/1000 + 1000*0.6*0.9)/30 + 800/200) * 1.75));
  });

  it('caps TMA at TMA_CAP', () => {
    const atCap = calculateMagicDamageRange(TMA_CAP, 1500, 0.6, 1.4, 1.25);
    const overCap = calculateMagicDamageRange(2200, 1500, 0.6, 1.4, 1.25);
    expect(overCap).toEqual(atCap);
  });
});

describe('calculateRangeCap', () => {
  it('computes range cap for 494% skill damage', () => {
    const cap = calculateRangeCap(199999, 494);
    expect(cap).toBeCloseTo(40485.627, 2);
  });

  it('computes range cap for 760% SE damage', () => {
    const cap = calculateRangeCap(199999, 760);
    expect(cap).toBeCloseTo(26315.658, 2);
  });
});

describe('calculateAdjustedRange', () => {
  it('returns average when not capping (Hero High, normal)', () => {
    const range = { min: 10714, max: 19488, average: 15101 };
    const adjusted = calculateAdjustedRange(range, 40485.627);
    expect(adjusted).toBe(15101);
  });

  it('returns average when not capping (Hero High, SE)', () => {
    const range = { min: 10714, max: 19488, average: 15101 };
    const adjusted = calculateAdjustedRange(range, 26315.658);
    expect(adjusted).toBe(15101);
  });

  it('correctly adjusts range when capping', () => {
    const range = { min: 10000, max: 20000, average: 15000 };
    const adjusted = calculateAdjustedRange(range, 15000);
    expect(adjusted).toBe(13750);
  });

  it('returns cap when cap <= min', () => {
    const range = { min: 10000, max: 20000, average: 15000 };
    const adjusted = calculateAdjustedRange(range, 5000);
    expect(adjusted).toBe(5000);
  });
});
