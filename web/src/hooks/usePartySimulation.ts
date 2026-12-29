import { useMemo } from 'react';
import {
  computeBuffAttribution,
  simulateParty,
  findOptimalParty,
  PARTY_PRESETS,
  type Party,
  type PartySimulationResult,
  type PresetParty,
} from '@metra/engine';
import { discoveredData, gameData } from '../data/bundle.js';
import { VARIANT_CLASS_SLUGS } from '../utils/class-colors.js';

export interface SlotSwapOption {
  className: string;
  partyDpsDelta: number;
  newTotalDps: number;
}

export interface UsePartySimulationResult {
  result: PartySimulationResult | null;
  presets: PresetParty[];
  slotSwapOptions: (memberIndex: number) => SlotSwapOption[];
}

export function usePartySimulation(members: string[]): UsePartySimulationResult {
  const { classDataMap, builds } = discoveredData;

  const result = useMemo(() => {
    if (members.length === 0) return null;
    const party: Party = { name: 'Custom', members: members.map(className => ({ className })) };
    return computeBuffAttribution(party, classDataMap, builds, gameData);
  }, [members, classDataMap, builds]);

  const presets = useMemo(() => {
    return PARTY_PRESETS.map(preset => {
      if (!preset.autoComputed) return preset;
      try {
        if (preset.name === 'Meta') {
          const opt = findOptimalParty(classDataMap, builds, gameData, 6, {
            excluded: [...VARIANT_CLASS_SLUGS],
          });
          return { ...preset, members: opt.optimal.members.map(m => ({ className: m.className })) };
        }
        if (preset.name === 'No Support') {
          const opt = findOptimalParty(classDataMap, builds, gameData, 6,
            { excluded: ['bowmaster', 'marksman', 'bucc', ...VARIANT_CLASS_SLUGS] });
          return { ...preset, members: opt.optimal.members.map(m => ({ className: m.className })) };
        }
      } catch {
        // optimization failed — return preset with empty members (will be disabled in UI)
      }
      return preset;
    });
  }, [classDataMap, builds]);

  const slotSwapOptions = useMemo(() => {
    if (!result) return () => [];
    const allClasses = [...classDataMap.keys()].filter(
      c => builds.has(c) && !VARIANT_CLASS_SLUGS.has(c),
    );
    return (memberIndex: number): SlotSwapOption[] => {
      const options: SlotSwapOption[] = [];
      for (const candidate of allClasses) {
        const swapped = members.map((m, i) => (i === memberIndex ? candidate : m));
        const party: Party = { name: 'Swap', members: swapped.map(className => ({ className })) };
        const swapResult = simulateParty(party, classDataMap, builds, gameData);
        options.push({ className: candidate, partyDpsDelta: swapResult.totalDps - result.totalDps, newTotalDps: swapResult.totalDps });
      }
      options.sort((a, b) => b.partyDpsDelta - a.partyDpsDelta);
      return options;
    };
  }, [result, members, classDataMap, builds]);

  return { result, presets, slotSwapOptions };
}
