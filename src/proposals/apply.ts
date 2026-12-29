import type { ClassSkillData } from '@metra/engine';
import type { Proposal } from './types.js';

const VALID_SKILL_FIELDS: ReadonlySet<string> = new Set([
  'basePower', 'multiplier', 'hitCount', 'speedCategory', 'weaponType', 'name',
  'attackType', 'builtInCritRate', 'builtInCritDamageBonus', 'element', 'maxTargets',
  'fixedDamage', 'comboGroup', 'attackRatio', 'knockbackRecovery', 'bounceDecay',
  'hidden', 'headline', 'bullseye', 'seCritFormula',
]);

export function skillSlug(name: string): string {
  return name.toLowerCase().replace(/[(),/]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

function parseTarget(target: string): { className: string; slug: string } {
  const dotIndex = target.indexOf('.');
  if (dotIndex === -1) throw new Error(`Invalid target "${target}": must be "className.skill-slug"`);
  return { className: target.slice(0, dotIndex), slug: target.slice(dotIndex + 1) };
}

export function applyProposal(
  classDataMap: Map<string, ClassSkillData>,
  proposal: Proposal,
): Map<string, ClassSkillData> {
  const cloned = new Map<string, ClassSkillData>();
  for (const [key, value] of classDataMap) cloned.set(key, JSON.parse(JSON.stringify(value)));

  const total = proposal.changes.length;
  for (let i = 0; i < total; i++) {
    const change = proposal.changes[i];
    const prefix = total > 1 ? `Change ${i + 1}/${total} (${change.target}.${change.field}): ` : '';
    const { className, slug } = parseTarget(change.target);
    const classData = cloned.get(className.toLowerCase());
    if (!classData) {
      throw new Error(`${prefix}Class "${className}" not found. Available: ${[...cloned.keys()].join(', ')}`);
    }
    const skill = classData.skills.find((s) => skillSlug(s.name) === slug);
    if (!skill) {
      throw new Error(
        `${prefix}Skill "${slug}" not found in ${className}. Available: ${classData.skills.map((s) => skillSlug(s.name)).join(', ')}`,
      );
    }
    if (!VALID_SKILL_FIELDS.has(change.field)) {
      throw new Error(
        `${prefix}Unknown field "${change.field}" on skill "${slug}". Valid fields: ${[...VALID_SKILL_FIELDS].join(', ')}`,
      );
    }
    const record = skill as unknown as Record<string, unknown>;
    if (change.from !== undefined && record[change.field] !== change.from) {
      throw new Error(
        `${prefix}Stale proposal: ${change.target}.${change.field} is ${record[change.field]}, expected ${change.from}`,
      );
    }
    record[change.field] = change.to;
  }

  return cloned;
}
