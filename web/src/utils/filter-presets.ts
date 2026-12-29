import type { PresetFilterState } from './filter-state.js';

export interface FilterPreset {
  id: string;
  name: string;
  state: PresetFilterState;
  builtIn: boolean;
}

export const BUILTIN_PRESETS: FilterPreset[] = [
  { id: 'builtin-bossing', name: 'Bossing', state: {}, builtIn: true },
  { id: 'builtin-training', name: 'Training', state: { targets: 15, groups: ['main', 'multi-target'] }, builtIn: true },
  {
    id: 'builtin-unbuffed',
    name: 'Unbuffed',
    state: {
      buffs: { sharpEyes: false, echoActive: false, speedInfusion: false, mwLevel: 0, attackPotion: 0 },
    },
    builtIn: true,
  },
];

const USER_KEY = 'royals-sim:filter-presets';
const DISMISSED_KEY = 'royals-sim:filter-presets:dismissed';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadUserPresets(): FilterPreset[] {
  return readJson<FilterPreset[]>(USER_KEY, []);
}

export function saveUserPresets(presets: FilterPreset[]): void {
  localStorage.setItem(USER_KEY, JSON.stringify(presets));
}

export function loadDismissedIds(): Set<string> {
  return new Set(readJson<string[]>(DISMISSED_KEY, []));
}

export function saveDismissedIds(ids: Set<string>): void {
  localStorage.setItem(DISMISSED_KEY, JSON.stringify([...ids]));
}

export function mergePresets(userPresets: FilterPreset[], dismissedIds: Set<string>): FilterPreset[] {
  return [...BUILTIN_PRESETS.filter((p) => !dismissedIds.has(p.id)), ...userPresets];
}
