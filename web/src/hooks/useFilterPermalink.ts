import { useEffect, useRef } from 'react';
import type { SimulationFiltersContextType } from '../context/SimulationFiltersContext.js';
import { setFilterInUrl, clearFilterFromUrl } from '../utils/filter-url.js';

export function useFilterPermalink(controls: SimulationFiltersContextType): void {
  const initialized = useRef(false);
  const { filterState } = controls;

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      return;
    }
    if (Object.keys(filterState).length === 0) clearFilterFromUrl();
    else setFilterInUrl(filterState);
  }, [filterState]);
}
