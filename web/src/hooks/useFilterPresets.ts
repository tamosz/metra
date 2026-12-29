import { useState, useMemo, useCallback } from 'react';
import { useSimulationFilters } from '../context/SimulationFiltersContext.js';
import { filterStatesEqual } from '../utils/filter-state.js';
import {
  type FilterPreset,
  loadUserPresets,
  saveUserPresets,
  loadDismissedIds,
  saveDismissedIds,
  mergePresets,
} from '../utils/filter-presets.js';

export interface FilterPresetsState {
  presets: FilterPreset[];
  activePresetId: string | null;
  isDirty: boolean;
  save: (name: string) => void;
  remove: (id: string) => void;
  apply: (id: string) => void;
  revert: () => void;
  deselect: () => void;
}

export function useFilterPresets(): FilterPresetsState {
  const { filterState, applyFilterState } = useSimulationFilters();

  const [userPresets, setUserPresets] = useState<FilterPreset[]>(loadUserPresets);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(loadDismissedIds);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const presets = useMemo(() => mergePresets(userPresets, dismissedIds), [userPresets, dismissedIds]);

  const activePreset = useMemo(
    () => (activePresetId ? presets.find((p) => p.id === activePresetId) ?? null : null),
    [activePresetId, presets],
  );

  const isDirty = useMemo(
    () => (activePreset ? !filterStatesEqual(filterState, activePreset.state) : false),
    [activePreset, filterState],
  );

  const apply = useCallback(
    (id: string) => {
      const preset = presets.find((p) => p.id === id);
      if (!preset) return;
      setActivePresetId(id);
      applyFilterState(preset.state, true);
    },
    [presets, applyFilterState],
  );

  const revert = useCallback(() => {
    const preset = activePresetId ? presets.find((p) => p.id === activePresetId) : undefined;
    if (preset) applyFilterState(preset.state, true);
  }, [activePresetId, presets, applyFilterState]);

  const deselect = useCallback(() => setActivePresetId(null), []);

  const save = useCallback(
    (name: string) => {
      const id = 'preset-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const next = [...loadUserPresets(), { id, name, state: filterState, builtIn: false }];
      setUserPresets(next);
      saveUserPresets(next);
      setActivePresetId(id);
    },
    [filterState],
  );

  const remove = useCallback((id: string) => {
    if (id.startsWith('builtin-')) {
      const next = loadDismissedIds();
      next.add(id);
      setDismissedIds(next);
      saveDismissedIds(next);
    } else {
      const next = loadUserPresets().filter((p) => p.id !== id);
      setUserPresets(next);
      saveUserPresets(next);
    }
    setActivePresetId((prev) => (prev === id ? null : prev));
  }, []);

  return { presets, activePresetId, isDirty, save, remove, apply, revert, deselect };
}
