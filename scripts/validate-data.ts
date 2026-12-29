/**
 * Validates all JSON data files in data/ against expected schemas and
 * cross-references. Catches structural issues (missing fields, wrong types,
 * invalid references, mismatched sums) that TypeScript can't catch because
 * data files are loaded at runtime.
 *
 * Run: npm run validate-data
 */

import { existsSync, readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';

const DATA_DIR = resolve(import.meta.dirname, '../data');

const errors: string[] = [];

function fail(file: string, message: string) {
  errors.push(`${file}: ${message}`);
}

function loadJson(relativePath: string): unknown {
  const fullPath = resolve(DATA_DIR, relativePath);
  try {
    return JSON.parse(readFileSync(fullPath, 'utf-8'));
  } catch (err) {
    fail(relativePath, `Failed to parse JSON: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

const VALID_DAMAGE_FORMULAS = new Set(['standard', 'throwingStar', 'magic']);
const VALID_CRIT_FORMULAS = new Set(['addBeforeMultiply', 'multiplicative', 'scaleOnBase']);
const VALID_STATS = new Set(['STR', 'DEX', 'INT', 'LUK']);
const VALID_CATEGORIES = new Set(['physical', 'mage']);

// --- Validate weapons.json ---
function validateWeapons(): Set<string> {
  const validWeaponTypes = new Set<string>();
  const data = loadJson('weapons.json') as { types?: unknown[] } | null;
  if (!data) return validWeaponTypes;
  if (!Array.isArray(data.types)) {
    fail('weapons.json', 'Missing "types" array');
    return validWeaponTypes;
  }
  for (let i = 0; i < data.types.length; i++) {
    const w = data.types[i] as Record<string, unknown>;
    if (typeof w.name !== 'string') {
      fail('weapons.json', `types[${i}]: missing "name" string`);
    } else {
      validWeaponTypes.add(w.name);
    }
    if (typeof w.slashMultiplier !== 'number') fail('weapons.json', `types[${i}]: missing "slashMultiplier" number`);
    if (typeof w.stabMultiplier !== 'number') fail('weapons.json', `types[${i}]: missing "stabMultiplier" number`);
  }
  return validWeaponTypes;
}

// --- Validate attack-speed.json ---
function validateAttackSpeed(): Set<string> {
  const validCategories = new Set<string>();
  const data = loadJson('attack-speed.json') as { categories?: string[]; entries?: unknown[] } | null;
  if (!data) return validCategories;
  if (!Array.isArray(data.categories) || data.categories.length === 0) {
    fail('attack-speed.json', 'Missing or empty "categories" array');
    return validCategories;
  }
  for (const cat of data.categories) {
    if (typeof cat === 'string') validCategories.add(cat);
  }
  if (!Array.isArray(data.entries) || data.entries.length === 0) {
    fail('attack-speed.json', 'Missing or empty "entries" array');
    return validCategories;
  }
  for (let i = 0; i < data.entries.length; i++) {
    const entry = data.entries[i] as Record<string, unknown>;
    if (typeof entry.speed !== 'number') fail('attack-speed.json', `entries[${i}]: missing "speed" number`);
    if (typeof entry.times !== 'object' || entry.times === null) {
      fail('attack-speed.json', `entries[${i}]: missing "times" object`);
    } else {
      for (const cat of data.categories) {
        if (typeof (entry.times as Record<string, unknown>)[cat] !== 'number') {
          fail('attack-speed.json', `entries[${i}]: missing time for category "${cat}"`);
        }
      }
    }
  }
  return validCategories;
}

// --- Validate mw.json ---
function validateMW() {
  const data = loadJson('mw.json') as { entries?: unknown[] } | null;
  if (!data) return;
  if (!Array.isArray(data.entries) || data.entries.length === 0) {
    fail('mw.json', 'Missing or empty "entries" array');
    return;
  }
  const levels = new Set<number>();
  for (let i = 0; i < data.entries.length; i++) {
    const entry = data.entries[i] as Record<string, unknown>;
    if (typeof entry.level !== 'number' || !Number.isInteger(entry.level)) {
      fail('mw.json', `entries[${i}]: "level" must be an integer`);
    } else {
      levels.add(entry.level);
    }
    if (typeof entry.multiplier !== 'number' || entry.multiplier < 1) {
      fail('mw.json', `entries[${i}]: "multiplier" must be >= 1, got ${entry.multiplier}`);
    }
  }
  for (let level = 0; level <= 20; level++) {
    if (!levels.has(level)) {
      fail('mw.json', `Missing entry for MW level ${level}`);
    }
  }
}

// --- Validate gear-budget.json ---
function validateGearBudget(): Record<string, number> | null {
  const data = loadJson('gear-budget.json') as Record<string, unknown> | null;
  if (!data) return null;
  const requiredFields = [
    'gearPrimary',
    'gearSecondary',
    'nonWeaponWATK',
    'scrollBonus',
    'basePrimary',
    'baseSecondary',
    'attackPotion',
  ];
  const budget: Record<string, number> = {};
  for (const field of requiredFields) {
    const val = data[field];
    if (typeof val !== 'number' || val <= 0) {
      fail('gear-budget.json', `"${field}" must be a positive number, got ${val}`);
    } else {
      budget[field] = val;
    }
  }
  return budget;
}

// --- Validate gear-slots.json ---
function validateGearSlots(budget: Record<string, number> | null) {
  const data = loadJson('gear-slots.json') as Record<string, unknown> | null;
  if (!data) return;
  let totalPrimary = 0;
  let totalSecondary = 0;
  let totalWatk = 0;
  for (const [slot, raw] of Object.entries(data)) {
    if (typeof raw !== 'object' || raw === null) {
      fail('gear-slots.json', `Slot "${slot}" must be an object`);
      continue;
    }
    const stats = raw as Record<string, unknown>;
    for (const key of ['primary', 'secondary', 'watk']) {
      if (typeof stats[key] !== 'number' || (stats[key] as number) < 0) {
        fail('gear-slots.json', `${slot}.${key} must be a non-negative number`);
      }
    }
    totalPrimary += typeof stats.primary === 'number' ? stats.primary : 0;
    totalSecondary += typeof stats.secondary === 'number' ? stats.secondary : 0;
    totalWatk += typeof stats.watk === 'number' ? stats.watk : 0;
  }
  if (budget) {
    if (budget.gearPrimary !== undefined && totalPrimary !== budget.gearPrimary) {
      fail('gear-slots.json', `Sum of slot primary (${totalPrimary}) does not match gear-budget.json gearPrimary (${budget.gearPrimary})`);
    }
    if (budget.gearSecondary !== undefined && totalSecondary !== budget.gearSecondary) {
      fail('gear-slots.json', `Sum of slot secondary (${totalSecondary}) does not match gear-budget.json gearSecondary (${budget.gearSecondary})`);
    }
    if (budget.nonWeaponWATK !== undefined && totalWatk !== budget.nonWeaponWATK) {
      fail('gear-slots.json', `Sum of slot watk (${totalWatk}) does not match gear-budget.json nonWeaponWATK (${budget.nonWeaponWATK})`);
    }
  }
}

// --- Validate skill files ---
function validateSkillFile(
  filename: string,
  validCategories: Set<string>,
  validWeaponTypes: Set<string>,
) {
  const data = loadJson(`skills/${filename}`) as Record<string, unknown> | null;
  if (!data) return;
  const file = `skills/${filename}`;

  if (typeof data.className !== 'string' || data.className.trim() === '') {
    fail(file, 'Missing "className" string');
  }
  if (typeof data.mastery !== 'number' || data.mastery <= 0 || data.mastery > 1) {
    fail(file, `"mastery" must be > 0 and <= 1, got ${data.mastery}`);
  }
  if (typeof data.primaryStat !== 'string' || !VALID_STATS.has(data.primaryStat)) {
    fail(file, `"primaryStat" must be one of ${[...VALID_STATS].join('/')}, got "${data.primaryStat}"`);
  }
  if (data.secondaryStat !== undefined) {
    const sec = data.secondaryStat;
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

  const damageFormula = (data.damageFormula as string | undefined) ?? 'standard';
  const isStandardFormula = damageFormula === 'standard';

  const skillNames = new Set<string>();
  for (let i = 0; i < data.skills.length; i++) {
    const skill = data.skills[i] as Record<string, unknown>;
    const prefix = `skills[${i}]`;
    if (typeof skill.name !== 'string' || skill.name.trim() === '') {
      fail(file, `${prefix}: missing "name" string`);
    } else {
      if (skillNames.has(skill.name)) {
        fail(file, `${prefix}: duplicate skill name "${skill.name}"`);
      }
      skillNames.add(skill.name);
    }
    if (skill.fixedDamage === undefined) {
      if (typeof skill.basePower !== 'number' || skill.basePower <= 0) {
        fail(file, `${prefix} "${skill.name}": "basePower" must be > 0`);
      }
      if (typeof skill.multiplier !== 'number' || skill.multiplier <= 0) {
        fail(file, `${prefix} "${skill.name}": "multiplier" must be > 0`);
      }
      if (typeof skill.hitCount !== 'number' || skill.hitCount <= 0 || !Number.isInteger(skill.hitCount)) {
        fail(file, `${prefix} "${skill.name}": "hitCount" must be a positive integer`);
      }
    }
    if (typeof skill.speedCategory !== 'string' || skill.speedCategory.trim() === '') {
      fail(file, `${prefix} "${skill.name}": missing "speedCategory" string`);
    } else if (validCategories.size > 0 && !validCategories.has(skill.speedCategory)) {
      fail(file, `${prefix} "${skill.name}": unknown "speedCategory" "${skill.speedCategory}"`);
    }
    if (typeof skill.weaponType !== 'string' || skill.weaponType.trim() === '') {
      fail(file, `${prefix} "${skill.name}": missing "weaponType" string`);
    } else if (isStandardFormula && validWeaponTypes.size > 0 && !validWeaponTypes.has(skill.weaponType)) {
      fail(file, `${prefix} "${skill.name}": unknown "weaponType" "${skill.weaponType}"`);
    }
    if (skill.maxTargets !== undefined && (typeof skill.maxTargets !== 'number' || skill.maxTargets < 1)) {
      fail(file, `${prefix} "${skill.name}": "maxTargets" must be >= 1`);
    }
    if (skill.seCritFormula !== undefined && !VALID_CRIT_FORMULAS.has(skill.seCritFormula as string)) {
      fail(file, `${prefix} "${skill.name}": invalid "seCritFormula": "${skill.seCritFormula}"`);
    }
  }
}

// --- Validate base files (*.base.json) ---
function validateBaseFile(filename: string, validWeaponTypes: Set<string>) {
  const data = loadJson(`gear-templates/${filename}`) as Record<string, unknown> | null;
  if (!data) return;
  const file = `gear-templates/${filename}`;

  if (typeof data.className !== 'string' || data.className.trim() === '') {
    fail(file, 'Missing "className" string');
  }
  if (typeof data.category !== 'string' || !VALID_CATEGORIES.has(data.category)) {
    fail(file, `"category" must be "physical" or "mage", got "${data.category}"`);
  }
  if (typeof data.primaryStat !== 'string' || !VALID_STATS.has(data.primaryStat)) {
    fail(file, `"primaryStat" must be one of ${[...VALID_STATS].join('/')}, got "${data.primaryStat}"`);
  }
  const sec = data.secondaryStat;
  if (typeof sec === 'string') {
    if (!VALID_STATS.has(sec)) fail(file, `"secondaryStat" invalid: "${sec}"`);
  } else if (Array.isArray(sec)) {
    for (const s of sec) {
      if (!VALID_STATS.has(s as string)) fail(file, `"secondaryStat" array contains invalid stat: "${s}"`);
    }
  } else {
    fail(file, '"secondaryStat" must be a string or array of strings');
  }
  if (typeof data.weaponType !== 'string' || data.weaponType.trim() === '') {
    fail(file, 'Missing "weaponType" string');
  } else if (
    data.category === 'physical' &&
    data.weaponType !== 'Claw' &&
    validWeaponTypes.size > 0 &&
    !validWeaponTypes.has(data.weaponType)
  ) {
    fail(file, `Unknown physical "weaponType": "${data.weaponType}"`);
  }
  if (typeof data.weaponSpeed !== 'number') fail(file, 'Missing "weaponSpeed" number');
  if (typeof data.godlyCleanWATK !== 'number' || data.godlyCleanWATK <= 0) {
    fail(file, `"godlyCleanWATK" must be > 0, got ${data.godlyCleanWATK}`);
  }
  if (typeof data.weaponStat !== 'number' || data.weaponStat < 0) {
    fail(file, `"weaponStat" must be >= 0, got ${data.weaponStat}`);
  }
  if (typeof data.projectile !== 'number' || data.projectile < 0) {
    fail(file, `"projectile" must be >= 0, got ${data.projectile}`);
  }
}

// --- Validate shared gear files (e.g. mage-shared-gear.json) ---
function validateGearBreakdown(file: string, raw: unknown) {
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
      if (typeof val !== 'number') {
        fail(file, `gearBreakdown.${slot}.${key} must be a number`);
      }
    }
  }
}

function validateSharedGearFile(filename: string) {
  const data = loadJson(`gear-templates/${filename}`);
  if (!data) return;
  validateGearBreakdown(`gear-templates/${filename}`, data);
}

// --- Validate gear templates ---
function validateStatBlock(file: string, blockName: string, block: unknown) {
  const stats = block as Record<string, unknown> | undefined;
  if (!stats || typeof stats !== 'object') {
    fail(file, `Missing "${blockName}" object`);
    return;
  }
  for (const stat of VALID_STATS) {
    if (typeof stats[stat] !== 'number') {
      fail(file, `${blockName}.${stat} must be a number`);
    }
  }
}

function validateGearTemplate(filename: string) {
  const data = loadJson(`gear-templates/${filename}`) as Record<string, unknown> | null;
  if (!data) return;
  const file = `gear-templates/${filename}`;

  if (data.extends !== undefined) {
    if (typeof data.extends !== 'string' || !existsSync(resolve(DATA_DIR, `gear-templates/${data.extends}.base.json`))) {
      fail(file, `"extends" references missing base file "${String(data.extends)}.base.json"`);
    }
    if (data.sharedGear !== undefined) {
      if (typeof data.sharedGear !== 'string' || !existsSync(resolve(DATA_DIR, `gear-templates/${data.sharedGear}.json`))) {
        fail(file, `"sharedGear" references missing file "${String(data.sharedGear)}.json"`);
      }
    }
    validateStatBlock(file, 'baseStats', data.baseStats);
    if (typeof data.attackPotion !== 'number' || data.attackPotion <= 0) {
      fail(file, '"attackPotion" must be a positive number');
    }
    validateGearBreakdown(file, data.gearBreakdown);
    return;
  }

  if (typeof data.className !== 'string') fail(file, 'Missing "className" string');
  if (typeof data.weaponType !== 'string') fail(file, 'Missing "weaponType" string');
  if (typeof data.weaponSpeed !== 'number') fail(file, 'Missing "weaponSpeed" number');
  if (typeof data.totalWeaponAttack !== 'number' || data.totalWeaponAttack <= 0) {
    fail(file, '"totalWeaponAttack" must be a positive number');
  }
  if (typeof data.mwLevel !== 'number') fail(file, 'Missing "mwLevel" number');

  validateStatBlock(file, 'baseStats', data.baseStats);
  validateStatBlock(file, 'gearStats', data.gearStats);
}

// --- Run all validations ---
console.log('Validating data files...\n');

const validWeaponTypes = validateWeapons();
const validCategories = validateAttackSpeed();
validateMW();
const budget = validateGearBudget();
validateGearSlots(budget);

const skillFiles = readdirSync(resolve(DATA_DIR, 'skills')).filter((f) => f.endsWith('.json'));
for (const f of skillFiles) validateSkillFile(f, validCategories, validWeaponTypes);

const allTemplateDirFiles = readdirSync(resolve(DATA_DIR, 'gear-templates')).filter((f) => f.endsWith('.json'));
const baseFiles = allTemplateDirFiles.filter((f) => f.endsWith('.base.json'));
const sharedGearFiles = allTemplateDirFiles.filter((f) => f.startsWith('mage-shared-'));
const templateFiles = allTemplateDirFiles.filter((f) => !f.endsWith('.base.json') && !f.startsWith('mage-shared-'));

for (const f of baseFiles) validateBaseFile(f, validWeaponTypes);
for (const f of sharedGearFiles) validateSharedGearFile(f);
for (const f of templateFiles) validateGearTemplate(f);

if (errors.length > 0) {
  console.error(`Found ${errors.length} data validation error(s):\n`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
} else {
  console.log(
    `Validated ${skillFiles.length} skill files, ${baseFiles.length} base files, ${sharedGearFiles.length} shared gear files, and ${templateFiles.length} gear templates. All OK.`
  );
}
