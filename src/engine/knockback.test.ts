import { describe, it, expect } from 'vitest';
import {
  calculateDodgeChance,
  calculateKnockbackProbability,
  calculateKnockbackUptime,
  getKnockbackRecovery,
  computeAvoidability,
  DEFAULT_KB_RECOVERY,
  CHANNEL_WIND_UP,
  type SkillEntry,
  type CharacterBuild,
  type MWData,
} from '@metra/engine';

function makeSkill(overrides: Partial<SkillEntry> = {}): SkillEntry {
  return {
    name: 'Test Skill',
    basePower: 100,
    multiplier: 1,
    hitCount: 1,
    speedCategory: 'Test',
    weaponType: '2H Sword',
    ...overrides,
  };
}

describe('calculateDodgeChance', () => {
  it('returns minDodge when avoidability is 0 (non-thief)', () => {
    expect(calculateDodgeChance(0, 250)).toBeCloseTo(0.02);
  });

  it('returns minDodge when avoidability is 0 (thief)', () => {
    expect(calculateDodgeChance(0, 250, { minDodge: 0.05, maxDodge: 0.95 })).toBeCloseTo(0.05);
  });

  it('computes linear dodge for moderate avoidability', () => {
    expect(calculateDodgeChance(300, 250)).toBeCloseTo(0.2667, 3);
  });

  it('caps at maxDodge for non-thieves (80%)', () => {
    expect(calculateDodgeChance(1000, 250)).toBeCloseTo(0.80);
  });

  it('caps at maxDodge for thieves (95%)', () => {
    expect(calculateDodgeChance(1000, 100, { minDodge: 0.05, maxDodge: 0.95 })).toBeCloseTo(0.95);
  });

  it('spot-check: Voodoos (acc ~210), 756 avoid = 80% cap', () => {
    expect(calculateDodgeChance(756, 210)).toBeCloseTo(0.80);
  });

  it('spot-check: NL 300 avoid vs boss acc 250', () => {
    expect(calculateDodgeChance(300, 250, { minDodge: 0.05, maxDodge: 0.95 })).toBeCloseTo(0.2667, 3);
  });

  it('spot-check: warrior 10 avoid vs boss acc 250 hits floor', () => {
    expect(calculateDodgeChance(10, 250)).toBeCloseTo(0.02);
  });

  it('applies level penalty to avoidability', () => {
    expect(calculateDodgeChance(300, 250, { levelDifference: 20 })).toBeCloseTo(0.2578, 3);
  });

  it('level penalty does not reduce avoidability below 0', () => {
    expect(calculateDodgeChance(10, 250, { levelDifference: 200 })).toBeCloseTo(0.02);
  });

  it('handles 0 accuracy gracefully (returns maxDodge)', () => {
    expect(calculateDodgeChance(100, 0)).toBeCloseTo(0.80);
  });

  it('negative level difference is ignored', () => {
    expect(calculateDodgeChance(300, 250, { levelDifference: -10 })).toBeCloseTo(0.2667, 3);
  });
});

describe('calculateKnockbackProbability', () => {
  it('returns 1.0 with no defenses', () => {
    expect(calculateKnockbackProbability(0, 0, 0)).toBe(1.0);
  });

  it('returns 0.1 for warrior with 90% stance', () => {
    expect(calculateKnockbackProbability(0, 0.9, 0)).toBeCloseTo(0.1);
  });

  it('returns 0.7 for Night Lord with 30% shadow shifter', () => {
    expect(calculateKnockbackProbability(0, 0, 0.3)).toBeCloseTo(0.7);
  });

  it('returns 0.6 for Shadower with 40% shadow shifter', () => {
    expect(calculateKnockbackProbability(0, 0, 0.4)).toBeCloseTo(0.6);
  });

  it('combines dodge and stance multiplicatively', () => {
    expect(calculateKnockbackProbability(0.2, 0.9, 0)).toBeCloseTo(0.08);
  });

  it('combines all three defenses', () => {
    expect(calculateKnockbackProbability(0.1, 0.5, 0.3)).toBeCloseTo(0.315);
  });

  it('returns 0 when any defense is 100%', () => {
    expect(calculateKnockbackProbability(0, 1.0, 0)).toBe(0);
    expect(calculateKnockbackProbability(0, 0, 1.0)).toBe(0);
  });
});

describe('calculateKnockbackUptime', () => {
  it('returns 1.0 when KB probability is 0 (full stance)', () => {
    expect(calculateKnockbackUptime(0, 1.5, 0.5)).toBe(1.0);
  });

  it('warrior with 90% stance loses ~3% uptime', () => {
    const uptime = calculateKnockbackUptime(0.1, 1.5, 0.5);
    expect(uptime).toBeCloseTo(0.97, 2);
  });

  it('Night Lord with 30% shifter loses ~23% uptime on burst skills', () => {
    const uptime = calculateKnockbackUptime(0.7, 1.5, 0.5);
    expect(uptime).toBeCloseTo(0.77, 2);
  });

  it('Shadower with 40% shifter loses ~20% uptime on burst skills', () => {
    const uptime = calculateKnockbackUptime(0.6, 1.5, 0.5);
    expect(uptime).toBeCloseTo(0.80, 2);
  });

  it('no-defense class with channeled skill loses heavily', () => {
    const uptime = calculateKnockbackUptime(1.0, 1.5, 0.7);
    expect(uptime).toBeCloseTo(0.533, 2);
  });

  it('clamps to minimum 0.1', () => {
    const uptime = calculateKnockbackUptime(1.0, 0.5, 2.0);
    expect(uptime).toBe(0.1);
  });

  it('i-frame skill (recovery=0) has no uptime loss', () => {
    const uptime = calculateKnockbackUptime(1.0, 1.5, 0);
    expect(uptime).toBe(1.0);
  });

  it('throws when bossAttackInterval is zero or negative', () => {
    expect(() => calculateKnockbackUptime(0.5, 0, 0.5)).toThrow(/bossAttackInterval must be positive/);
    expect(() => calculateKnockbackUptime(0.5, -1, 0.5)).toThrow(/bossAttackInterval must be positive/);
  });
});

describe('getKnockbackRecovery', () => {
  it('returns explicit knockbackRecovery when set', () => {
    const skill = makeSkill({ knockbackRecovery: 0 });
    expect(getKnockbackRecovery(skill, 0.69)).toBe(0);
  });

  it('returns explicit knockbackRecovery even for channeled attack time', () => {
    const skill = makeSkill({ knockbackRecovery: 0.5 });
    expect(getKnockbackRecovery(skill, 0.12)).toBe(0.5);
  });

  it('detects channeled skills by 0.12s attack time', () => {
    const skill = makeSkill();
    expect(getKnockbackRecovery(skill, 0.12)).toBe(DEFAULT_KB_RECOVERY + CHANNEL_WIND_UP);
  });

  it('returns DEFAULT_KB_RECOVERY for normal skills', () => {
    const skill = makeSkill();
    expect(getKnockbackRecovery(skill, 0.69)).toBe(DEFAULT_KB_RECOVERY);
    expect(getKnockbackRecovery(skill, 0.60)).toBe(DEFAULT_KB_RECOVERY);
    expect(getKnockbackRecovery(skill, 2.34)).toBe(DEFAULT_KB_RECOVERY);
  });
});

const MW_DATA: MWData = [
  { level: 0, multiplier: 1.00 },
  { level: 20, multiplier: 1.10 },
];

function makeBuild(overrides: Partial<CharacterBuild> = {}): CharacterBuild {
  return {
    className: 'Test',
    baseStats: { STR: 4, DEX: 4, INT: 4, LUK: 4 },
    gearStats: { STR: 0, DEX: 0, INT: 0, LUK: 0 },
    totalWeaponAttack: 200,
    weaponType: '2H Sword',
    weaponSpeed: 6,
    attackPotion: 140,
    projectile: 0,
    echoActive: true,
    mwLevel: 20,
    speedInfusion: true,
    sharpEyes: true,
    ...overrides,
  };
}

describe('computeAvoidability', () => {
  it('Night Lord: high LUK primary, moderate DEX secondary', () => {
    const build = makeBuild({
      baseStats: { STR: 4, DEX: 23, INT: 4, LUK: 999 },
      gearStats: { STR: 0, DEX: 168, INT: 0, LUK: 316 },
      mwLevel: 20,
    });
    expect(computeAvoidability(build, MW_DATA, 30)).toBe(785);
  });

  it('warrior: low LUK, moderate DEX secondary', () => {
    const build = makeBuild({
      baseStats: { STR: 999, DEX: 23, INT: 4, LUK: 4 },
      gearStats: { STR: 316, DEX: 168, INT: 0, LUK: 0 },
      mwLevel: 20,
    });
    expect(computeAvoidability(build, MW_DATA, 30)).toBe(80);
  });

  it('archer: high DEX primary', () => {
    const build = makeBuild({
      baseStats: { STR: 23, DEX: 999, INT: 4, LUK: 4 },
      gearStats: { STR: 168, DEX: 316, INT: 0, LUK: 0 },
      mwLevel: 20,
    });
    expect(computeAvoidability(build, MW_DATA, 30)).toBe(385);
  });

  it('mage: minimal LUK and DEX', () => {
    const build = makeBuild({
      baseStats: { STR: 4, DEX: 4, INT: 999, LUK: 4 },
      gearStats: { STR: 0, DEX: 0, INT: 300, LUK: 168 },
      mwLevel: 20,
    });
    expect(computeAvoidability(build, MW_DATA, 30)).toBe(117);
  });

  it('MW off reduces avoidability', () => {
    const build = makeBuild({
      baseStats: { STR: 4, DEX: 23, INT: 4, LUK: 999 },
      gearStats: { STR: 0, DEX: 168, INT: 0, LUK: 316 },
      mwLevel: 0,
    });
    expect(computeAvoidability(build, MW_DATA, 30)).toBe(735);
  });

  it('zero equipment avoid', () => {
    const build = makeBuild({
      baseStats: { STR: 999, DEX: 23, INT: 4, LUK: 4 },
      gearStats: { STR: 316, DEX: 168, INT: 0, LUK: 0 },
      mwLevel: 20,
    });
    expect(computeAvoidability(build, MW_DATA)).toBe(50);
  });
});
