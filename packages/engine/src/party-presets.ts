import type { Party } from './party.js';

export type PresetParty = Party & {
  description: string;
  autoComputed?: boolean;
};

const p = (name: string, description: string, classes: string[], autoComputed?: boolean): PresetParty => ({
  name,
  description,
  members: classes.map((className) => ({ className })),
  ...(autoComputed ? { autoComputed } : {}),
});

export const PARTY_PRESETS: PresetParty[] = [
  p('Meta', 'Highest total party DPS (auto-computed)', [], true),
  p('No Support', 'Pure DPS — no SE or SI', [], true),
  p('Warriors + SI', 'Full warrior lineup with Buccaneer for Speed Infusion', ['hero', 'hero', 'dark-knight', 'dark-knight', 'paladin', 'bucc']),
  p('Rainbow', 'One of each archetype', ['hero', 'dark-knight', 'night-lord', 'bowmaster', 'bucc', 'archmage-il']),
  p('Thief Gang', 'Crit-stacking thieves with SE support', ['night-lord', 'night-lord', 'night-lord', 'shadower', 'shadower', 'bowmaster']),
  p('Pirate Crew', 'Buccaneers and Corsairs with SE', ['bucc', 'bucc', 'sair', 'sair', 'bowmaster', 'hero']),
  p('Mage Council', 'All three mage classes with SE', ['archmage-il', 'archmage-fp', 'bishop', 'bishop', 'bowmaster', 'hero']),
  p('Archer Stack', 'Maximum ranged DPS with SI', ['bowmaster', 'bowmaster', 'marksman', 'marksman', 'hero', 'bucc']),
  p('Glass Cannon', 'Maximum single-target DPS, no defensive utility', ['night-lord', 'night-lord', 'night-lord', 'night-lord', 'bowmaster', 'bucc']),
  p('One of Each', 'No duplicates — every slot is different', ['night-lord', 'bowmaster', 'hero', 'bucc', 'dark-knight', 'shadower']),
  p('Paladin Party', 'Paladins lead the charge', ['paladin', 'paladin', 'paladin', 'bowmaster', 'bucc', 'hero']),
  p('Corsair Fleet', 'Battleships with full support', ['sair', 'sair', 'sair', 'sair', 'bowmaster', 'bucc']),
];
