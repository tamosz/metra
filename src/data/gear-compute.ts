import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
  computeBuildFromBudget,
  type CharacterBuild,
  type ClassBase,
  type GearBudget,
  type MWData,
} from '@metra/engine';

export type { ClassBase, GearBudget } from '@metra/engine';

const DATA_DIR = resolve(import.meta.dirname, '../../data');

let budgetCache: GearBudget | null = null;
let mwCache: MWData | null = null;

function loadGearBudget(): GearBudget {
  if (!budgetCache) {
    budgetCache = JSON.parse(
      readFileSync(resolve(DATA_DIR, 'gear-budget.json'), 'utf-8')
    ) as GearBudget;
  }
  return budgetCache;
}

function loadMWData(): MWData {
  if (!mwCache) {
    const raw = JSON.parse(
      readFileSync(resolve(DATA_DIR, 'mw.json'), 'utf-8')
    ) as { entries: MWData };
    mwCache = raw.entries;
  }
  return mwCache;
}

export function computeBuild(base: ClassBase): CharacterBuild {
  return computeBuildFromBudget(base, loadGearBudget(), loadMWData());
}
