/**
 * Validates all JSON data files in data/ against expected schemas and
 * cross-references. Run: npm run validate-data
 */

import { existsSync, readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';

const DATA_DIR = resolve(import.meta.dirname, '../data');
const errors: string[] = [];

const VALID_DAMAGE_FORMULAS = new Set(['standard', 'throwingStar', 'magic']);
const VALID_CRIT_FORMULAS = new Set(['addBeforeMultiply', 'multiplicative', 'scaleOnBase']);
const VALID_STATS = new Set(['STR', 'DEX', 'INT', 'LUK']);
const VALID_CATEGORIES = new Set(['physical', 'mage']);

function fail(file: string, message: string) {
  errors.push(`${file}: ${message}`);
}

function loadJson(relativePath: string): unknown {
  try {
    return JSON.parse(readFileSync(resolve(DATA_DIR, relativePath), 'utf-8'));
  } catch (err) {
    fail(relativePath, `Failed to parse JSON: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

function assertNonEmptyString(file: string, label: string, val: unknown): val is string {
  if (typeof val !== 'string' || val.trim() === '') {
    fail(file, `Missing or empty "${label}" string`);
    return false;
  }
  return true;
}

function assertNumber(
  file: string,
  label: string,
  val: unknown,
  opts?: { gt?: number; gte?: number; lte?: number; int?: boolean },
): val is number {
  if (typeof val !== 'number') {
    fail(file, `"${label}" must be a number, got ${val}`);
    return false;
  }
  if (opts?.int && !Number.isInteger(val)) {
    fail(file, `"${label}" must be an integer, got ${val}`);
    return false;
  }
  if (opts?.gt !== undefined && val <= opts.gt) {
    fail(file, `"${label}" must be > ${opts.gt}, got ${val}`);
    return false;
  }
  if (opts?.gte !== undefined && val < opts.gte) {
    fail(file, `"${label}" must be >= ${opts.gte}, got ${val}`);
    return false;
  }
  if (opts?.lte !== undefined && val > opts.lte) {
    fail(file, `"${label}" must be <= ${opts.lte}, got ${val}`);
    return false;
  }
  return true;
}

function assertSecondaryStat(file: string, sec: unknown, required: boolean) {
  if (sec === undefined) {
    if (required) fail(file, '"secondaryStat" must be a string or array of strings');
    return;
  }
  if (typeof sec === 'string') {
    if (!VALID_STATS.has(sec)) fail(file, `"secondaryStat" invalid: "${sec}"`);
  } else if (Array.isArray(sec)) {
    for (const s of sec) {
      if (!VALID_STATS.has(s as string)) fail(file, `"secondaryStat" array contains invalid stat: "${s}"`);
    }
  } else {
    fail(file, '"secondaryStat" must be a string or array of strings');
  }
}

function assertStatBlock(file: string, blockName: string, block: unknown) {
  if (!block || typeof block !== 'object') {
    fail(file, `Missing "${blockName}" object`);
    return;
  }
  const stats = block as Record<string, unknown>;
  for (const stat of VALID_STATS) assertNumber(file, `${blockName}.${stat}`, stats[stat]);
}

function assertGearBreakdown(file: string, raw: unknown) {
  if (typeof raw !== 'object' || raw === null) {
    fail(file, 'gearBreakdown must be an object');
    return;
  }
  for (const [slot, values] of Object.entries(raw as Record<string, unknown>)) {
    if (slot === 'comment') continue;
    if (typeof values !== 'object' || values === null) {
      fail(file, `gearBreakdown.${slot} must be an object`);
      continue;
    }
    for (const [key, val] of Object.entries(values as Record<string, unknown>)) {
      assertNumber(file, `gearBreakdown.${slot}.${key}`, val);
    }
  }
}

function validateWeapons(): Set<string> {
  const valid = new Set<string>();
  const data = loadJson('weapons.json') as { types?: Record<string, unknown>[] } | null;
  if (!data) return valid;
  if (!Array.isArray(data.types)) {
    fail('weapons.json', 'Missing "types" array');
    return valid;
  }
  data.types.forEach((w, i) => {
    if (assertNonEmptyString('weapons.json', `types[${i}].name`, w.name)) valid.add(w.name);
    assertNumber('weapons.json', `types[${i}].slashMultiplier`, w.slashMultiplier);
    assertNumber('weapons.json', `types[${i}].stabMultiplier`, w.stabMultiplier);
  });
  return valid;
}

function validateAttackSpeed(): Set<string> {
  const valid = new Set<string>();
  const data = loadJson('attack-speed.json') as { categories?: unknown[]; entries?: Record<string, unknown>[] } | null;
  if (!data) return valid;
  if (!Array.isArray(data.categories) || data.categories.length === 0) {
    fail('attack-speed.json', 'Missing or empty "categories" array');
    return valid;
  }
  for (const cat of data.categories) if (typeof cat === 'string') valid.add(cat);
  if (!Array.isArray(data.entries) || data.entries.length === 0) {
    fail('attack-speed.json', 'Missing or empty "entries" array');
    return valid;
  }
  data.entries.forEach((entry, i) => {
    assertNumber('attack-speed.json', `entries[${i}].speed`, entry.speed);
    if (typeof entry.times !== 'object' || entry.times === null) {
      fail('attack-speed.json', `entries[${i}]: missing "times" object`);
    } else {
      for (const cat of data.categories!) {
        assertNumber('attack-speed.json', `entries[${i}].times.${String(cat)}`, (entry.times as Record<string, unknown>)[String(cat)]);
      }
    }
  });
  return valid;
}

function validateMW() {
  const data = loadJson('mw.json') as { entries?: Record<string, unknown>[] } | null;
  if (!data) return;
  if (!Array.isArray(data.entries) || data.entries.length === 0) {
    fail('mw.json', 'Missing or empty "entries" array');
    return;
  }
  const levels = new Set<number>();
  data.entries.forEach((entry, i) => {
    if (assertNumber('mw.json', `entries[${i}].level`, entry.level, { int: true })) levels.add(entry.level);
    assertNumber('mw.json', `entries[${i}].multiplier`, entry.multiplier, { gte: 1 });
  });
  for (let level = 0; level <= 20; level++) {
    if (!levels.has(level)) fail('mw.json', `Missing entry for MW level ${level}`);
  }
}

function validateGearBudget(): Record<string, number> | null {
  const data = loadJson('gear-budget.json') as Record<string, unknown> | null;
  if (!data) return null;
  const budget: Record<string, number> = {};
  for (const field of ['gearPrimary', 'gearSecondary', 'nonWeaponWATK', 'scrollBonus', 'basePrimary', 'baseSecondary', 'attackPotion']) {
    if (assertNumber('gear-budget.json', field, data[field], { gt: 0 })) budget[field] = data[field];
  }
  return budget;
}

function validateGearSlots(budget: Record<string, number> | null) {
  const data = loadJson('gear-slots.json') as Record<string, unknown> | null;
  if (!data) return;
  const totals = { primary: 0, secondary: 0, watk: 0 };
  for (const [slot, raw] of Object.entries(data)) {
    if (typeof raw !== 'object' || raw === null) {
      fail('gear-slots.json', `Slot "${slot}" must be an object`);
      continue;
    }
    const stats = raw as Record<string, unknown>;
    for (const key of ['primary', 'secondary', 'watk'] as const) {
      if (assertNumber('gear-slots.json', `${slot}.${key}`, stats[key], { gte: 0 })) totals[key] += stats[key];
    }
  }
  if (!budget) return;
  const checks: [keyof typeof totals, string][] = [
    ['primary', 'gearPrimary'],
    ['secondary', 'gearSecondary'],
    ['watk', 'nonWeaponWATK'],
  ];
  for (const [slotKey, budgetKey] of checks) {
    if (budget[budgetKey] !== undefined && totals[slotKey] !== budget[budgetKey]) {
      fail('gear-slots.json', `Sum of slot ${slotKey} (${totals[slotKey]}) does not match gear-budget.json ${budgetKey} (${budget[budgetKey]})`);
    }
  }
}

function validateSkillFile(filename: string, validCategories: Set<string>, validWeaponTypes: Set<string>) {
  const file = `skills/${filename}`;
  const data = loadJson(file) as Record<string, unknown> | null;
  if (!data) return;

  assertNonEmptyString(file, 'className', data.className);
  assertNumber(file, 'mastery', data.mastery, { gt: 0, lte: 1 });
  if (typeof data.primaryStat !== 'string' || !VALID_STATS.has(data.primaryStat)) {
    fail(file, `"primaryStat" must be one of ${[...VALID_STATS].join('/')}, got "${data.primaryStat}"`);
  }
  assertSecondaryStat(file, data.secondaryStat, false);
  if (data.damageFormula !== undefined && !VALID_DAMAGE_FORMULAS.has(data.damageFormula as string)) {
    fail(file, `Invalid "damageFormula": "${data.damageFormula}"`);
  }
  if (data.seCritFormula !== undefined && !VALID_CRIT_FORMULAS.has(data.seCritFormula as string)) {
    fail(file, `Invalid "seCritFormula": "${data.seCritFormula}"`);
  }
  if (!Array.isArray(data.skills) || data.skills.length === 0) {
    fail(file, 'Missing or empty "skills" array');
    return;
  }

  const isStandardFormula = ((data.damageFormula as string | undefined) ?? 'standard') === 'standard';
  const skillNames = new Set<string>();
  data.skills.forEach((raw, i) => {
    const skill = raw as Record<string, unknown>;
    const prefix = `skills[${i}] "${String(skill.name)}"`;
    if (assertNonEmptyString(file, `skills[${i}].name`, skill.name)) {
      if (skillNames.has(skill.name)) fail(file, `skills[${i}]: duplicate skill name "${skill.name}"`);
      skillNames.add(skill.name);
    }
    if (skill.fixedDamage === undefined) {
      assertNumber(file, `${prefix}.basePower`, skill.basePower, { gt: 0 });
      assertNumber(file, `${prefix}.multiplier`, skill.multiplier, { gt: 0 });
      assertNumber(file, `${prefix}.hitCount`, skill.hitCount, { gt: 0, int: true });
    }
    if (assertNonEmptyString(file, `${prefix}.speedCategory`, skill.speedCategory) && validCategories.size > 0 && !validCategories.has(skill.speedCategory)) {
      fail(file, `${prefix}: unknown "speedCategory" "${skill.speedCategory}"`);
    }
    if (assertNonEmptyString(file, `${prefix}.weaponType`, skill.weaponType) && isStandardFormula && validWeaponTypes.size > 0 && !validWeaponTypes.has(skill.weaponType)) {
      fail(file, `${prefix}: unknown "weaponType" "${skill.weaponType}"`);
    }
    if (skill.maxTargets !== undefined) assertNumber(file, `${prefix}.maxTargets`, skill.maxTargets, { gte: 1 });
    if (skill.seCritFormula !== undefined && !VALID_CRIT_FORMULAS.has(skill.seCritFormula as string)) {
      fail(file, `${prefix}: invalid "seCritFormula": "${skill.seCritFormula}"`);
    }
  });
}

function validateBaseFile(filename: string, validWeaponTypes: Set<string>) {
  const file = `gear-templates/${filename}`;
  const data = loadJson(file) as Record<string, unknown> | null;
  if (!data) return;

  assertNonEmptyString(file, 'className', data.className);
  if (typeof data.category !== 'string' || !VALID_CATEGORIES.has(data.category)) {
    fail(file, `"category" must be "physical" or "mage", got "${data.category}"`);
  }
  if (typeof data.primaryStat !== 'string' || !VALID_STATS.has(data.primaryStat)) {
    fail(file, `"primaryStat" must be one of ${[...VALID_STATS].join('/')}, got "${data.primaryStat}"`);
  }
  assertSecondaryStat(file, data.secondaryStat, true);
  if (assertNonEmptyString(file, 'weaponType', data.weaponType) && data.category === 'physical' && data.weaponType !== 'Claw' && validWeaponTypes.size > 0 && !validWeaponTypes.has(data.weaponType)) {
    fail(file, `Unknown physical "weaponType": "${data.weaponType}"`);
  }
  assertNumber(file, 'weaponSpeed', data.weaponSpeed);
  assertNumber(file, 'godlyCleanWATK', data.godlyCleanWATK, { gt: 0 });
  assertNumber(file, 'weaponStat', data.weaponStat, { gte: 0 });
  assertNumber(file, 'projectile', data.projectile, { gte: 0 });
}

function validateGearTemplate(filename: string) {
  const file = `gear-templates/${filename}`;
  const data = loadJson(file) as Record<string, unknown> | null;
  if (!data) return;

  if (data.extends !== undefined) {
    if (typeof data.extends !== 'string' || !existsSync(resolve(DATA_DIR, `gear-templates/${data.extends}.base.json`))) {
      fail(file, `"extends" references missing base file "${String(data.extends)}.base.json"`);
    }
    if (data.sharedGear !== undefined && (typeof data.sharedGear !== 'string' || !existsSync(resolve(DATA_DIR, `gear-templates/${data.sharedGear}.json`)))) {
      fail(file, `"sharedGear" references missing file "${String(data.sharedGear)}.json"`);
    }
    assertStatBlock(file, 'baseStats', data.baseStats);
    assertNumber(file, 'attackPotion', data.attackPotion, { gt: 0 });
    assertGearBreakdown(file, data.gearBreakdown);
    return;
  }

  assertNonEmptyString(file, 'className', data.className);
  assertNonEmptyString(file, 'weaponType', data.weaponType);
  assertNumber(file, 'weaponSpeed', data.weaponSpeed);
  assertNumber(file, 'totalWeaponAttack', data.totalWeaponAttack, { gt: 0 });
  assertNumber(file, 'mwLevel', data.mwLevel);
  assertStatBlock(file, 'baseStats', data.baseStats);
  assertStatBlock(file, 'gearStats', data.gearStats);
}

console.log('Validating data files...\n');

const validWeaponTypes = validateWeapons();
const validCategories = validateAttackSpeed();
validateMW();
validateGearSlots(validateGearBudget());

const skillFiles = readdirSync(resolve(DATA_DIR, 'skills')).filter((f) => f.endsWith('.json'));
for (const f of skillFiles) validateSkillFile(f, validCategories, validWeaponTypes);

const templateDirFiles = readdirSync(resolve(DATA_DIR, 'gear-templates')).filter((f) => f.endsWith('.json'));
const baseFiles = templateDirFiles.filter((f) => f.endsWith('.base.json'));
const sharedGearFiles = templateDirFiles.filter((f) => f.startsWith('mage-shared-'));
const templateFiles = templateDirFiles.filter((f) => !f.endsWith('.base.json') && !f.startsWith('mage-shared-'));

for (const f of baseFiles) validateBaseFile(f, validWeaponTypes);
for (const f of sharedGearFiles) {
  const data = loadJson(`gear-templates/${f}`);
  if (data) assertGearBreakdown(`gear-templates/${f}`, data);
}
for (const f of templateFiles) validateGearTemplate(f);

if (errors.length > 0) {
  console.error(`Found ${errors.length} data validation error(s):\n`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `Validated ${skillFiles.length} skill files, ${baseFiles.length} base files, ${sharedGearFiles.length} shared gear files, and ${templateFiles.length} gear templates. All OK.`,
);
