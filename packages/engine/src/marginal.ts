import type { CharacterBuild, ClassSkillData, SkillEntry, GameData, StatName } from './types.js';
import { calculateSkillDps } from './dps.js';

export interface MarginalGain {
  stat: string;
  currentValue: number;
  dpsGain: number;
  percentGain: number;
}

export function calculateMarginalGains(
  build: CharacterBuild,
  classData: ClassSkillData,
  skill: SkillEntry,
  gameData: GameData,
): MarginalGain[] {
  const baseDps = calculateSkillDps(build, classData, skill, gameData).dps;
  const pct = (gain: number) => (baseDps > 0 ? (gain / baseDps) * 100 : 0);

  const watkDps = calculateSkillDps(
    { ...build, totalWeaponAttack: build.totalWeaponAttack + 1 }, classData, skill, gameData,
  ).dps;
  const gains: MarginalGain[] = [{
    stat: 'WATK',
    currentValue: build.totalWeaponAttack,
    dpsGain: watkDps - baseDps,
    percentGain: pct(watkDps - baseDps),
  }];

  const secondaryKeys: StatName[] = Array.isArray(classData.secondaryStat)
    ? classData.secondaryStat
    : [classData.secondaryStat];
  const allStatKeys: StatName[] = [
    classData.primaryStat,
    ...secondaryKeys.filter((k) => k !== classData.primaryStat),
  ];

  for (const statKey of allStatKeys) {
    const newDps = calculateSkillDps(
      { ...build, gearStats: { ...build.gearStats, [statKey]: build.gearStats[statKey] + 1 } },
      classData, skill, gameData,
    ).dps;
    gains.push({
      stat: statKey,
      currentValue: build.gearStats[statKey],
      dpsGain: newDps - baseDps,
      percentGain: pct(newDps - baseDps),
    });
  }

  return gains.sort((a, b) => b.dpsGain - a.dpsGain);
}
