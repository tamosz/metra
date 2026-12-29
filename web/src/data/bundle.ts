import {
  computeBuildAtPowerLevel as engineComputeBuildAtPowerLevel,
  computeBuildFromBudget,
  resolveMageBuild,
  scaleBudget as engineScaleBudget,
  type WeaponData,
  type AttackSpeedData,
  type MWData,
  type GameData,
  type ClassSkillData,
  type CharacterBuild,
  type ClassBase,
  type GearBreakdown,
  type GearBudget,
} from '@metra/engine';

export type { ClassBase, GearBudget } from '@metra/engine';

// Static imports — bundled at build time, no fetch latency
import weaponsJson from '@data/weapons.json';
import attackSpeedJson from '@data/attack-speed.json';
import mwJson from '@data/mw.json';
import gearBudgetJson from '@data/gear-budget.json';
import gearSlotsJson from '@data/gear-slots.json';

// Skill data
const skillModules = import.meta.glob('@data/skills/*.json', { eager: true, import: 'default' }) as Record<string, ClassSkillData>;

// Gear template class bases
const baseModules = import.meta.glob('@data/gear-templates/*.base.json', { eager: true, import: 'default' }) as Record<string, ClassBase>;

// Gear templates (exclude base files)
const templateModules = import.meta.glob([
  '@data/gear-templates/*.json',
  '!@data/gear-templates/*.base.json',
], { eager: true, import: 'default' }) as Record<string, Record<string, unknown>>;

export const weaponData: WeaponData = weaponsJson as WeaponData;
export const attackSpeedData: AttackSpeedData = attackSpeedJson as AttackSpeedData;
export const mwData: MWData = (mwJson as { entries: MWData }).entries;
export const gameData: GameData = { weaponData, attackSpeedData, mwData };

export interface GearSlotStats {
  primary: number;
  secondary: number;
  watk: number;
}

export type GearSlots = Record<string, GearSlotStats>;

export const gearSlots = gearSlotsJson as GearSlots;

const budget = gearBudgetJson as GearBudget;

export function scaleBudget(fraction: number): GearBudget {
  return engineScaleBudget(budget, fraction);
}

export function computeBuildAtPowerLevel(base: ClassBase, fraction: number): CharacterBuild {
  return engineComputeBuildAtPowerLevel(base, budget, mwData, fraction);
}

function findBaseForClass(className: string): ClassBase | null {
  for (const [path, base] of Object.entries(baseModules)) {
    const match = path.match(/\/([^/]+)\.base\.json$/);
    if (match && match[1] === className) return base;
  }
  return null;
}

function findTemplateModule(templateKey: string): Record<string, unknown> | null {
  const entry = Object.entries(templateModules).find(
    ([path]) => path.endsWith(`/${templateKey}.json`)
  );
  return entry ? entry[1] : null;
}

export function getAllClassBases(): Map<string, ClassBase> {
  const result = new Map<string, ClassBase>();
  for (const [path, base] of Object.entries(baseModules)) {
    const match = path.match(/\/([^/]+)\.base\.json$/);
    if (match) result.set(match[1], base);
  }
  return result;
}

export interface DiscoveryResult {
  classNames: string[];
  classDataMap: Map<string, ClassSkillData>;
  builds: Map<string, CharacterBuild>;
}

/**
 * Discover classes from bundled JSON data.
 * Physical classes: compute build from base + gear budget.
 * Mage classes: resolve the perfect-tier template via shared @metra/engine resolver.
 */
export function discoverClasses(): DiscoveryResult {
  const classDataMap = new Map<string, ClassSkillData>();
  const builds = new Map<string, CharacterBuild>();
  const classNames: string[] = [];

  for (const [path, data] of Object.entries(skillModules)) {
    const match = path.match(/\/([^/]+)\.json$/);
    if (!match) continue;
    const name = match[1];
    const classData: ClassSkillData = {
      ...data,
      sharpEyesCritRate: data.sharpEyesCritRate ?? 0.15,
      sharpEyesCritDamageBonus: data.sharpEyesCritDamageBonus ?? 140,
      seCritFormula: data.seCritFormula ?? 'addBeforeMultiply',
      damageFormula: data.damageFormula ?? 'standard',
    };
    classDataMap.set(name, classData);

    const base = findBaseForClass(name);
    if (!base) continue;

    if (base.category === 'physical') {
      builds.set(name, computeBuildFromBudget(base, budget, mwData));
      classNames.push(name);
    } else {
      const raw = findTemplateModule(`${name}-perfect`);
      if (raw) {
        let sharedBreakdown: GearBreakdown | undefined;
        if (typeof raw.sharedGear === 'string') {
          const sharedModule = findTemplateModule(raw.sharedGear as string);
          if (!sharedModule) {
            console.warn(`Shared gear file "${raw.sharedGear}" not found for ${name}`);
          } else {
            sharedBreakdown = sharedModule as GearBreakdown;
          }
        }

        builds.set(name, resolveMageBuild(base, raw, sharedBreakdown, mwData));
        classNames.push(name);
      }
    }
  }

  return { classNames, classDataMap, builds };
}

export const discoveredData = discoverClasses();
export const allClassBases = getAllClassBases();

export function getClassDisplayName(slug: string): string {
  return discoveredData.classDataMap.get(slug)?.className ?? slug;
}
