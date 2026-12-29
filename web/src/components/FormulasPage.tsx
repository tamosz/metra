import 'katex/dist/katex.min.css';
import { useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';
import { AccordionSection } from './formulas/AccordionSection.js';
import { StatCalculationSection } from './formulas/StatCalculationSection.js';
import { AttackCalculationSection } from './formulas/AttackCalculationSection.js';
import { DamageRangeSection } from './formulas/DamageRangeSection.js';
import { CriticalDamageSection } from './formulas/CriticalDamageSection.js';
import { AttackSpeedSection } from './formulas/AttackSpeedSection.js';
import { DamageCapSection } from './formulas/DamageCapSection.js';
import { DpsFormulaSection } from './formulas/DpsFormulaSection.js';
import { KnockbackModelingSection } from './formulas/KnockbackModelingSection.js';
import { ClassReferenceSection } from './formulas/ClassReferenceSection.js';
import { discoveredData } from '../data/bundle.js';
import {
  getClassMetadata,
  damageFormulaToTab,
  damageFormulaToAttackTab,
  type ClassMetadata,
} from './formulas/class-metadata.js';
import { getClassColor } from '../utils/class-colors.js';

interface SectionContext {
  selectedClass: string | null;
  classMeta: ClassMetadata | null;
}

interface SectionDef {
  id: string;
  label: string;
  subtitle: string;
  getSubtitle?: (meta: ClassMetadata) => string;
  render: (ctx: SectionContext) => ReactNode;
}

const DAMAGE_RANGE_LABELS: Record<string, string> = {
  standard: 'Standard formula',
  throwingStar: 'Throwing star formula',
  magic: 'Magic formula',
};

const SECTIONS: readonly SectionDef[] = [
  { id: 'stats', label: 'Stat Calculation', subtitle: 'MW boost, total stats', render: () => <StatCalculationSection /> },
  {
    id: 'attack',
    label: 'Attack Calculation',
    subtitle: 'Echo, total attack, weapon multipliers',
    getSubtitle: (m) =>
      m.damageFormula === 'magic'
        ? 'Mage echo, TMA, weapon multipliers'
        : `Physical echo, total attack, ${m.weaponType} multiplier`,
    render: ({ classMeta }) => (
      <AttackCalculationSection
        defaultTab={classMeta ? damageFormulaToAttackTab(classMeta.damageFormula) : undefined}
        highlightWeapon={classMeta?.weaponType}
      />
    ),
  },
  {
    id: 'damage-range',
    label: 'Damage Range',
    subtitle: 'Standard, throwing star, magic',
    getSubtitle: (m) => `${DAMAGE_RANGE_LABELS[m.damageFormula]} (${m.className})`,
    render: ({ classMeta }) => (
      <DamageRangeSection defaultTab={classMeta ? damageFormulaToTab(classMeta.damageFormula) : undefined} />
    ),
  },
  {
    id: 'crit',
    label: 'Critical Damage',
    subtitle: 'SE crit, built-in crit',
    getSubtitle: (m) => (m.builtInCritRate > 0 ? `SE crit, built-in ${Math.round(m.builtInCritRate * 100)}%` : 'SE crit'),
    render: ({ selectedClass }) => <CriticalDamageSection selectedClass={selectedClass} />,
  },
  { id: 'speed', label: 'Attack Speed', subtitle: 'Booster, SI, fixed-speed skills', render: () => <AttackSpeedSection /> },
  { id: 'damage-cap', label: 'Damage Cap', subtitle: '199,999 cap, adjusted ranges', render: () => <DamageCapSection /> },
  {
    id: 'dps',
    label: 'DPS Formula',
    subtitle: 'Skill %, crit weighting, combos',
    getSubtitle: (m) => (m.hasShadowPartner ? 'Skill %, crit weighting, Shadow Partner, combos' : 'Skill %, crit weighting, combos'),
    render: ({ selectedClass }) => <DpsFormulaSection selectedClass={selectedClass} />,
  },
  {
    id: 'knockback',
    label: 'Knockback Modeling',
    subtitle: 'Stance, dodge, uptime loss',
    getSubtitle: (m) => (m.hasStance ? 'Power Stance, uptime loss' : m.hasShifter ? 'Shadow Shifter, uptime loss' : 'No KB defense, uptime loss'),
    render: ({ selectedClass }) => <KnockbackModelingSection selectedClass={selectedClass} />,
  },
  {
    id: 'class-reference',
    label: 'Class Reference',
    subtitle: 'Per-class config table',
    render: ({ selectedClass }) => <ClassReferenceSection selectedClass={selectedClass} />,
  },
];

export function FormulasPage() {
  const [openSections, setOpenSections] = useState<Set<string>>(() => {
    const hash = window.location.hash.slice(1);
    return hash && SECTIONS.some((s) => s.id === hash) ? new Set([hash]) : new Set();
  });
  const [selectedClass, setSelectedClass] = useState<string | null>(null);

  const classMeta = useMemo(() => (selectedClass ? getClassMetadata(selectedClass) : null), [selectedClass]);
  const classEntries = useMemo(
    () => Array.from(discoveredData.classDataMap.entries())
      .map(([key, data]) => ({ key, className: data.className }))
      .sort((a, b) => a.className.localeCompare(b.className)),
    [],
  );

  const toggle = useCallback((id: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash && SECTIONS.some((s) => s.id === hash)) {
      setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, []);

  return (
    <div className="max-w-3xl">
      <h2 className="text-lg font-bold text-text-bright mb-2">Damage Formulas</h2>
      <p className="text-text-secondary mb-6">
        The exact formulas used by the simulator, from raw stats to final DPS.
      </p>

      <div className="mb-8 flex flex-wrap gap-1.5">
        {classEntries.map(({ key, className }) => {
          const isSelected = selectedClass === key;
          const color = getClassColor(className);
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedClass((prev) => (prev === key ? null : key))}
              className={`rounded-full px-3 py-1 text-xs transition-colors cursor-pointer border ${
                isSelected ? 'text-text-bright border-current' : 'text-text-muted border-transparent hover:text-text-secondary'
              }`}
              style={isSelected ? { color, borderColor: color } : undefined}
            >
              {className}
            </button>
          );
        })}
      </div>

      <div className="border-t border-border-default">
        {SECTIONS.map((section) => (
          <AccordionSection
            key={section.id}
            id={section.id}
            title={section.label}
            subtitle={classMeta && section.getSubtitle ? section.getSubtitle(classMeta) : section.subtitle}
            isOpen={openSections.has(section.id)}
            onToggle={() => toggle(section.id)}
          >
            {section.render({ selectedClass, classMeta })}
          </AccordionSection>
        ))}
      </div>
    </div>
  );
}
