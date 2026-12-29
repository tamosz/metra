import { useEffect, useRef } from 'react';
import type { SimulationFiltersContextType } from '../context/SimulationFiltersContext.js';
import { setFilterInUrl, clearFilterFromUrl } from '../utils/filter-url.js';
import { buildFilterState } from '../utils/filter-state.js';

export function useFilterPermalink(controls: SimulationFiltersContextType): void {
  const initialized = useRef(false);
  const {
    buffOverrides,
    elementModifiers,
    kbEnabled,
    bossAttackInterval,
    bossAccuracy,
    targetCount,
    capEnabled,
    activeGroups,
    breakdownEnabled,
  } = controls;

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      return;
    }

    const state = buildFilterState({
      buffOverrides,
      elementModifiers,
      kbEnabled,
      bossAttackInterval,
      bossAccuracy,
      targetCount,
      capEnabled,
      activeGroups,
      breakdownEnabled,
    });
    if (Object.keys(state).length === 0) {
      clearFilterFromUrl();
    } else {
      setFilterInUrl(state);
    }
  }, [
    buffOverrides,
    elementModifiers,
    kbEnabled,
    bossAttackInterval,
    bossAccuracy,
    targetCount,
    capEnabled,
    activeGroups,
    breakdownEnabled,
  ]);
}
