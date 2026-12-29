import type { ScenarioResult } from '@engine/proposals/types.js';
import { VARIANT_CLASSES } from './class-colors.js';

export type SkillGroupId = 'main' | 'warriors' | 'mages' | 'archers' | 'thieves' | 'pirates' | 'multi-target';

export interface SkillGroup {
  id: SkillGroupId;
  label: string;
}

export const SKILL_GROUPS: SkillGroup[] = [
  { id: 'main', label: 'Main' },
  { id: 'warriors', label: 'Warriors' },
  { id: 'mages', label: 'Mages' },
  { id: 'archers', label: 'Archers' },
  { id: 'thieves', label: 'Thieves' },
  { id: 'pirates', label: 'Pirates' },
  { id: 'multi-target', label: 'Multi-target' },
];

export const DEFAULT_SKILL_GROUPS: readonly SkillGroupId[] = ['main'] as const;

export const CLASS_TO_GROUP: Record<string, SkillGroupId> = {
  'Hero': 'warriors',
  'Hero (Axe)': 'warriors',
  'Hero (ST)': 'warriors',
  'Dark Knight': 'warriors',
  'Paladin': 'warriors',
  'Paladin (BW)': 'warriors',
  'Bishop': 'mages',
  'Archmage I/L': 'mages',
  'Archmage F/P': 'mages',
  'Bowmaster': 'archers',
  'Marksman': 'archers',
  'Night Lord': 'thieves',
  'Shadower': 'thieves',
  'Corsair': 'pirates',
  'Buccaneer': 'pirates',
};

export function isResultVisible(result: ScenarioResult, activeGroups: Set<SkillGroupId>): boolean {
  if (activeGroups.has('main') && result.headline !== false && !VARIANT_CLASSES.has(result.className)) return true;
  const classGroup = CLASS_TO_GROUP[result.className];
  if (classGroup && activeGroups.has(classGroup)) return true;
  return activeGroups.has('multi-target') && (result.maxTargets ?? 1) > 1;
}
