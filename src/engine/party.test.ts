import { describe, it, expect } from 'vitest';
import {
  resolvePartyBuffs,
  simulateParty,
  computeBuffAttribution,
  type CharacterBuild,
  type ClassSkillData,
  type GameData,
  type Party,
} from '@metra/engine';

// ── Fixtures ──────────────────────────────────────────────────────────────────

function makeBuild(overrides: Partial<CharacterBuild> = {}): CharacterBuild {
  return {
    className: 'hero',
    baseStats: { STR: 999, DEX: 23, INT: 4, LUK: 4 },
    gearStats: { STR: 174, DEX: 102, INT: 0, LUK: 0 },
    totalWeaponAttack: 214,
    weaponType: '2H Sword',
    weaponSpeed: 6,
    attackPotion: 100,
    projectile: 0,
    echoActive: true,
    mwLevel: 20,
    speedInfusion: true,
    sharpEyes: true,
    ...overrides,
  };
}

function makeClassData(overrides: Partial<ClassSkillData> = {}): ClassSkillData {
  return {
    className: 'hero',
    mastery: 0.6,
    primaryStat: 'STR',
    secondaryStat: 'DEX',
    sharpEyesCritRate: 0.15,
    sharpEyesCritDamageBonus: 0.15,
    skills: [
      {
        name: 'Brandish',
        basePower: 260,
        multiplier: 1,
        hitCount: 2,
        speedCategory: 'Brandish',
        weaponType: '2H Sword',
      },
    ],
    ...overrides,
  };
}

// Archer with SE and a single skill
function makeArcherClassData(): ClassSkillData {
  return {
    className: 'bowmaster',
    mastery: 0.6,
    primaryStat: 'DEX',
    secondaryStat: 'STR',
    sharpEyesCritRate: 0.15,
    sharpEyesCritDamageBonus: 0.15,
    skills: [
      {
        name: 'Hurricane',
        basePower: 140,
        multiplier: 1,
        hitCount: 1,
        speedCategory: 'Brandish',
        weaponType: '2H Sword',
      },
    ],
  };
}

function makeArcherBuild(): CharacterBuild {
  return makeBuild({ className: 'bowmaster', weaponType: '2H Sword', sharpEyes: false });
}

const gameData: GameData = {
  weaponData: {
    types: [
      { name: '2H Sword', slashMultiplier: 4.6, stabMultiplier: 0 },
      { name: 'Claw', slashMultiplier: 0, stabMultiplier: 3.6 },
    ],
  },
  attackSpeedData: {
    categories: ['Brandish', 'Triple Throw'],
    entries: [
      { speed: 2, times: { Brandish: 0.63, 'Triple Throw': 0.60 } },
    ],
  },
  mwData: [
    { level: 0, multiplier: 1 },
    { level: 20, multiplier: 1.1 },
  ],
};

// ── resolvePartyBuffs (already covered in prior tests; just a sanity check) ──

describe('resolvePartyBuffs', () => {
  it('returns all false for a party with no buff providers', () => {
    const members = [
      { className: 'night-lord' },
      { className: 'night-lord' },
      { className: 'dark-knight' },
      { className: 'shadower' },
      { className: 'archmage-il' },
      { className: 'bishop' },
    ];
    const buffs = resolvePartyBuffs(members);
    expect(buffs.sharpEyes).toBe(false);
    expect(buffs.speedInfusion).toBe(false);
  });

  it('enables SE when Bowmaster is present', () => {
    const members = [{ className: 'bowmaster' }, { className: 'night-lord' }];
    expect(resolvePartyBuffs(members).sharpEyes).toBe(true);
  });

  it('enables SE when Marksman is present', () => {
    const members = [{ className: 'marksman' }, { className: 'night-lord' }];
    expect(resolvePartyBuffs(members).sharpEyes).toBe(true);
  });

  it('enables SI when Buccaneer is present', () => {
    const members = [{ className: 'bucc' }, { className: 'night-lord' }];
    expect(resolvePartyBuffs(members).speedInfusion).toBe(true);
  });

  it('does not double-apply buffs with duplicate buff providers', () => {
    const members = [
      { className: 'bowmaster' },
      { className: 'marksman' },
      { className: 'bucc' },
      { className: 'night-lord' },
    ];
    const buffs = resolvePartyBuffs(members);
    expect(buffs.sharpEyes).toBe(true);
    expect(buffs.speedInfusion).toBe(true);
  });

  it('handles empty party', () => {
    const buffs = resolvePartyBuffs([]);
    expect(buffs.sharpEyes).toBe(false);
    expect(buffs.speedInfusion).toBe(false);
  });
});

// ── simulateParty ─────────────────────────────────────────────────────────────

describe('simulateParty', () => {
  it('returns a result for each member', () => {
    const party: Party = {
      name: 'test',
      members: [{ className: 'hero' }, { className: 'hero' }],
    };
    const classDataMap = new Map([['hero', makeClassData()]]);
    const gearTemplates = new Map([['hero', makeBuild()]]);

    const result = simulateParty(party, classDataMap, gearTemplates, gameData);

    expect(result.members).toHaveLength(2);
    for (const member of result.members) {
      expect(member.className).toBe('hero');
      expect(member.dps).toBeGreaterThan(0);
      expect(member.skillName).toBeTruthy();
    }
  });

  it('total DPS equals sum of member DPS', () => {
    const party: Party = {
      name: 'test',
      members: [{ className: 'hero' }, { className: 'hero' }],
    };
    const classDataMap = new Map([['hero', makeClassData()]]);
    const gearTemplates = new Map([['hero', makeBuild()]]);

    const result = simulateParty(party, classDataMap, gearTemplates, gameData);
    const expectedTotal = result.members.reduce((sum, m) => sum + m.dps, 0);

    expect(result.totalDps).toBeCloseTo(expectedTotal, 5);
  });

  it('applies SE when an archer is in the party — hero DPS higher with SE', () => {
    // Party with SE provider
    const partyWithArcher: Party = {
      name: 'se party',
      members: [{ className: 'hero' }, { className: 'bowmaster' }],
    };
    // Party without SE provider
    const partyNoArcher: Party = {
      name: 'no se party',
      members: [{ className: 'hero' }, { className: 'hero' }],
    };

    const heroData = makeClassData();
    // Build with SE=false so the party-resolved buff is meaningful
    const heroBuildNoSE = makeBuild({ sharpEyes: false });
    const classDataMap = new Map([
      ['hero', heroData],
      ['bowmaster', makeArcherClassData()],
    ]);
    const gearTemplates = new Map([
      ['hero', heroBuildNoSE],
      ['bowmaster', makeArcherBuild()],
    ]);

    const withArcher = simulateParty(partyWithArcher, classDataMap, gearTemplates, gameData);
    const withoutArcher = simulateParty(partyNoArcher, classDataMap, gearTemplates, gameData);

    const heroDpsWithSE = withArcher.members.find((m) => m.className === 'hero')!.dps;
    const heroDpsWithoutSE = withoutArcher.members.find((m) => m.className === 'hero')!.dps;

    expect(heroDpsWithSE).toBeGreaterThan(heroDpsWithoutSE);
  });

  it('returns zero DPS for unknown class (no data available)', () => {
    const party: Party = {
      name: 'test',
      members: [{ className: 'unknown-class' }],
    };
    const classDataMap = new Map([['hero', makeClassData()]]);
    const gearTemplates = new Map([['hero', makeBuild()]]);

    const result = simulateParty(party, classDataMap, gearTemplates, gameData);

    expect(result.members[0].dps).toBe(0);
    expect(result.members[0].skillName).toBe('Unknown');
  });

  it('skips hidden skills when picking top skill', () => {
    const classDataWithHidden = makeClassData({
      skills: [
        {
          name: 'Visible Skill',
          basePower: 100,
          multiplier: 1,
          hitCount: 1,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
        },
        {
          name: 'Hidden Skill',
          basePower: 9999,
          multiplier: 1,
          hitCount: 1,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
          hidden: true,
        },
      ],
    });

    const party: Party = {
      name: 'test',
      members: [{ className: 'hero' }],
    };
    const classDataMap = new Map([['hero', classDataWithHidden]]);
    const gearTemplates = new Map([['hero', makeBuild()]]);

    const result = simulateParty(party, classDataMap, gearTemplates, gameData);
    expect(result.members[0].skillName).toBe('Visible Skill');
  });

  it('prefers headline mixed rotations over non-headline single skills', () => {
    const classDataWithMixed = makeClassData({
      skills: [
        {
          name: 'Cannon',
          basePower: 380,
          multiplier: 1,
          hitCount: 1,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
          headline: false,
        },
        {
          name: 'Rapid Fire',
          basePower: 200,
          multiplier: 1,
          hitCount: 1,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
          headline: false,
        },
      ],
      mixedRotations: [
        {
          name: 'Cannon + RF',
          description: 'Test mixed rotation',
          components: [
            { skill: 'Cannon', weight: 0.8 },
            { skill: 'Rapid Fire', weight: 0.2 },
          ],
        },
      ],
    });

    const party: Party = {
      name: 'test',
      members: [{ className: 'hero' }],
    };
    const classDataMap = new Map([['hero', classDataWithMixed]]);
    const gearTemplates = new Map([['hero', makeBuild()]]);

    const result = simulateParty(party, classDataMap, gearTemplates, gameData);
    expect(result.members[0].skillName).toBe('Cannon + RF');

    // Verify weighted DPS matches 0.8 * Cannon + 0.2 * Rapid Fire
    const cannonOnly = simulateParty(
      party,
      new Map([['hero', makeClassData({ skills: [classDataWithMixed.skills[0]] })]]),
      gearTemplates,
      gameData,
    ).members[0].dps;
    const rfOnly = simulateParty(
      party,
      new Map([['hero', makeClassData({ skills: [classDataWithMixed.skills[1]] })]]),
      gearTemplates,
      gameData,
    ).members[0].dps;
    expect(result.members[0].dps).toBeCloseTo(cannonOnly * 0.8 + rfOnly * 0.2, 5);
  });

  it('populates soloBaseline using only self-provided buffs', () => {
    const heroData = makeClassData();
    const archerData = makeArcherClassData();
    const classDataMap = new Map([
      ['hero', heroData],
      ['bowmaster', archerData],
    ]);
    const gearTemplates = new Map([
      ['hero', makeBuild({ sharpEyes: false })],
      ['bowmaster', makeArcherBuild()],
    ]);

    const result = simulateParty(
      { name: 'test', members: [{ className: 'hero' }, { className: 'bowmaster' }] },
      classDataMap,
      gearTemplates,
      gameData,
    );
    const hero = result.members.find((m) => m.className === 'hero')!;
    const archer = result.members.find((m) => m.className === 'bowmaster')!;
    // Hero gets SE from archer, so party DPS > soloBaseline (no SE)
    expect(hero.soloBaseline).toBeGreaterThan(0);
    expect(hero.dps).toBeGreaterThan(hero.soloBaseline);
    // Bowmaster provides SE to itself, so soloBaseline equals party DPS (no SI impact here)
    expect(archer.soloBaseline).toBeCloseTo(archer.dps, 5);
  });
});

// ── computeBuffAttribution ────────────────────────────────────────────────────

describe('computeBuffAttribution', () => {
  it('non-buff class (two night-lords) has zero buffContribution', () => {
    // Two night-lords provide no party buffs, so buffContribution should be zero
    const nightLordData = makeClassData({ className: 'night-lord' });
    const nightLordBuild = makeBuild({ className: 'night-lord' });

    const party: Party = {
      name: 'test',
      members: [{ className: 'night-lord' }, { className: 'night-lord' }],
    };
    const classDataMap = new Map([['night-lord', nightLordData]]);
    const gearTemplates = new Map([['night-lord', nightLordBuild]]);

    const result = computeBuffAttribution(party, classDataMap, gearTemplates, gameData);

    for (const member of result.members) {
      expect(member.buffContribution).toBe(0);
    }
  });

  it('archer has positive buffContribution from SE', () => {
    // Archer provides SE to the hero — removing the archer loses SE buff benefit
    const heroData = makeClassData({ skills: [{ name: 'Brandish', basePower: 260, multiplier: 1, hitCount: 2, speedCategory: 'Brandish', weaponType: '2H Sword' }] });
    const archerData = makeArcherClassData();
    const heroBuildNoSE = makeBuild({ sharpEyes: false });
    const archerBuild = makeArcherBuild();

    const party: Party = {
      name: 'test',
      members: [{ className: 'hero' }, { className: 'bowmaster' }],
    };
    const classDataMap = new Map([
      ['hero', heroData],
      ['bowmaster', archerData],
    ]);
    const gearTemplates = new Map([
      ['hero', heroBuildNoSE],
      ['bowmaster', archerBuild],
    ]);

    const result = computeBuffAttribution(party, classDataMap, gearTemplates, gameData);

    const archer = result.members.find((m) => m.className === 'bowmaster')!;
    expect(archer.buffContribution).toBeGreaterThan(0);
  });

});

// ── PartySimulationOptions ───────────────────────────────────────────────────

describe('simulateParty options', () => {
  it('applies elementModifiers and picks winning elementVariantGroup', () => {
    const paladinData = makeClassData({
      className: 'Paladin',
      skills: [
        {
          name: 'Blast (Holy)',
          elementVariantGroup: 'Blast',
          basePower: 580,
          multiplier: 1.4,
          hitCount: 1,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
          element: 'Holy',
        },
        {
          name: 'Blast (F/I/L)',
          nameTemplate: 'Blast ({element})',
          elementVariantGroup: 'Blast',
          basePower: 580,
          multiplier: 1.3,
          hitCount: 1,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
          elementOptions: ['Fire', 'Ice', 'Lightning'],
          headline: false,
        },
      ],
    });
    const classDataMap = new Map([['paladin', paladinData]]);
    const gearTemplates = new Map([['paladin', makeBuild({ className: 'Paladin' })]]);
    const party: Party = { name: 'elem', members: [{ className: 'paladin' }] };

    const neutral = simulateParty(party, classDataMap, gearTemplates, gameData);
    expect(neutral.members[0].skillName).toBe('Blast (Holy)');

    const fireWeak = simulateParty(party, classDataMap, gearTemplates, gameData, {
      elementModifiers: { Fire: 1.5 },
    });
    expect(fireWeak.members[0].skillName).toBe('Blast (Fire)');
    expect(fireWeak.totalDps).toBeGreaterThan(neutral.totalDps);
  });

  it('scales AoE skills with targetCount', () => {
    const heroData = makeClassData({
      skills: [
        {
          name: 'Brandish',
          basePower: 260,
          multiplier: 1,
          hitCount: 2,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
          maxTargets: 3,
        },
      ],
    });
    const classDataMap = new Map([['hero', heroData]]);
    const gearTemplates = new Map([['hero', makeBuild()]]);
    const party: Party = { name: 'aoe', members: [{ className: 'hero' }] };

    const single = simulateParty(party, classDataMap, gearTemplates, gameData, { targetCount: 1 });
    const multi = simulateParty(party, classDataMap, gearTemplates, gameData, { targetCount: 5 });
    expect(multi.totalDps).toBeCloseTo(single.totalDps * 3, 5);
  });

  it('reduces DPS under kbConfig more for classes without Stance', () => {
    const warriorData = makeClassData({ className: 'Hero', stanceRate: 0.9 });
    const mageData = makeClassData({ className: 'Bishop', stanceRate: 0 });
    const classDataMap = new Map([
      ['hero', warriorData],
      ['bishop', mageData],
    ]);
    const gearTemplates = new Map([
      ['hero', makeBuild()],
      ['bishop', makeBuild({ className: 'Bishop' })],
    ]);
    const kbConfig = { bossAttackInterval: 1.5, bossAccuracy: 250 };

    const baseHero = simulateParty({ name: 'h', members: [{ className: 'hero' }] }, classDataMap, gearTemplates, gameData);
    const kbHero = simulateParty({ name: 'h', members: [{ className: 'hero' }] }, classDataMap, gearTemplates, gameData, { kbConfig });
    const baseBishop = simulateParty({ name: 'b', members: [{ className: 'bishop' }] }, classDataMap, gearTemplates, gameData);
    const kbBishop = simulateParty({ name: 'b', members: [{ className: 'bishop' }] }, classDataMap, gearTemplates, gameData, { kbConfig });

    expect(kbHero.totalDps / baseHero.totalDps).toBeGreaterThan(kbBishop.totalDps / baseBishop.totalDps);
  });

  it('uses uncapped DPS when capEnabled is false', () => {
    const highPowerData = makeClassData({
      skills: [
        {
          name: 'Nuke',
          basePower: 2000,
          multiplier: 2,
          hitCount: 1,
          speedCategory: 'Brandish',
          weaponType: '2H Sword',
        },
      ],
    });
    const classDataMap = new Map([['hero', highPowerData]]);
    const gearTemplates = new Map([['hero', makeBuild({ totalWeaponAttack: 400 })]]);
    const party: Party = { name: 'cap', members: [{ className: 'hero' }] };

    const capped = simulateParty(party, classDataMap, gearTemplates, gameData, { capEnabled: true });
    const uncapped = simulateParty(party, classDataMap, gearTemplates, gameData, { capEnabled: false });
    expect(uncapped.totalDps).toBeGreaterThan(capped.totalDps);
  });
});
