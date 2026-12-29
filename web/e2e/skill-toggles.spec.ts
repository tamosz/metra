import { test, expect, type Page } from '@playwright/test';

const SKILL_GROUP_LABELS = ['Main', 'Warriors', 'Mages', 'Archers', 'Thieves', 'Pirates', 'Multi-target'];

const WARRIOR_CLASSES = ['Hero', 'Dark Knight', 'Paladin'];
const MAGE_CLASSES = ['Bishop', 'Archmage I/L', 'Archmage F/P'];
const ARCHER_CLASSES = ['Bowmaster', 'Marksman'];
const THIEF_CLASSES = ['Night Lord', 'Shadower'];
const PIRATE_CLASSES = ['Corsair', 'Buccaneer'];

function groupMenu(page: Page) {
  return page.getByRole('group', { name: 'Skill group filters' });
}

async function openSkillsMenu(page: Page) {
  if (!(await groupMenu(page).isVisible())) {
    const trigger = page.getByText('Skills', { exact: true }).locator('xpath=following-sibling::div/button');
    await trigger.click();
    await expect(groupMenu(page)).toBeVisible();
  }
}

async function closeSkillsMenu(page: Page) {
  if (await groupMenu(page).isVisible()) {
    await page.keyboard.press('Escape');
    await expect(groupMenu(page)).not.toBeVisible();
  }
}

async function toggleSkillGroup(page: Page, label: string) {
  await openSkillsMenu(page);
  await groupMenu(page).getByRole('menuitemcheckbox', { name: label, exact: true }).click();
}

function getTableClassNames(page: Page) {
  return page.getByTestId('ranking-table').locator('tbody tr td:nth-child(2)').allTextContents();
}

test.describe('skill group toggles', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('ranking-table')).toBeVisible();
  });

  test('all toggle items are visible with correct labels', async ({ page }) => {
    await openSkillsMenu(page);
    for (const label of SKILL_GROUP_LABELS) {
      await expect(groupMenu(page).getByRole('menuitemcheckbox', { name: label, exact: true })).toBeVisible();
    }
  });

  test('Main toggle is active by default, others are not', async ({ page }) => {
    await openSkillsMenu(page);
    await expect(groupMenu(page).getByRole('menuitemcheckbox', { name: 'Main', exact: true })).toHaveAttribute('aria-checked', 'true');
    for (const label of SKILL_GROUP_LABELS.slice(1)) {
      await expect(groupMenu(page).getByRole('menuitemcheckbox', { name: label, exact: true })).toHaveAttribute('aria-checked', 'false');
    }
  });

  test('deselecting all toggles shows empty state without crashing', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await expect(groupMenu(page).getByRole('menuitemcheckbox', { name: 'Main', exact: true })).toHaveAttribute('aria-checked', 'false');
    await closeSkillsMenu(page);

    const table = page.getByTestId('ranking-table');
    await expect(table.locator('tbody tr td')).toContainText('No results');

    await toggleSkillGroup(page, 'Main');
    await expect(groupMenu(page).getByRole('menuitemcheckbox', { name: 'Main', exact: true })).toHaveAttribute('aria-checked', 'true');
    await closeSkillsMenu(page);
    expect(await table.locator('tbody tr').count()).toBeGreaterThan(0);
  });

  test('Warriors toggle shows only warrior classes', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Warriors');
    await closeSkillsMenu(page);

    const classNames = await getTableClassNames(page);
    expect(classNames.length).toBeGreaterThan(0);
    for (const name of classNames) {
      expect(WARRIOR_CLASSES.some((c) => name.trim().includes(c))).toBe(true);
    }
  });

  test('Mages toggle shows only mage classes', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Mages');
    await closeSkillsMenu(page);

    const classNames = await getTableClassNames(page);
    expect(classNames.length).toBeGreaterThan(0);
    for (const name of classNames) {
      expect(MAGE_CLASSES.some((c) => name.trim().includes(c))).toBe(true);
    }
  });

  test('Archers toggle shows only archer classes', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Archers');
    await closeSkillsMenu(page);

    const classNames = await getTableClassNames(page);
    expect(classNames.length).toBeGreaterThan(0);
    for (const name of classNames) {
      expect(ARCHER_CLASSES.some((c) => name.trim().includes(c))).toBe(true);
    }
  });

  test('Thieves toggle shows only thief classes', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Thieves');
    await closeSkillsMenu(page);

    const classNames = await getTableClassNames(page);
    expect(classNames.length).toBeGreaterThan(0);
    for (const name of classNames) {
      expect(THIEF_CLASSES.some((c) => name.trim().includes(c))).toBe(true);
    }
  });

  test('Pirates toggle shows only pirate classes', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Pirates');
    await closeSkillsMenu(page);

    const classNames = await getTableClassNames(page);
    expect(classNames.length).toBeGreaterThan(0);
    for (const name of classNames) {
      expect(PIRATE_CLASSES.some((c) => name.trim().includes(c))).toBe(true);
    }
  });

  test('multiple toggles are additive — combining groups shows union of classes', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Warriors');
    await closeSkillsMenu(page);
    const warriorOnly = await getTableClassNames(page);

    await toggleSkillGroup(page, 'Mages');
    await closeSkillsMenu(page);
    const warriorAndMage = await getTableClassNames(page);

    expect(warriorAndMage.length).toBeGreaterThan(warriorOnly.length);
    for (const name of warriorAndMage) {
      expect([...WARRIOR_CLASSES, ...MAGE_CLASSES].some((c) => name.trim().includes(c))).toBe(true);
    }
  });

  test('Main toggle excludes weapon variant classes (Hero Axe, Hero ST, Paladin BW)', async ({ page }) => {
    const classNames = await getTableClassNames(page);
    for (const name of classNames) {
      const trimmed = name.trim();
      expect(trimmed).not.toContain('Hero (Axe)');
      expect(trimmed).not.toContain('Hero (ST)');
      expect(trimmed).not.toContain('Paladin (BW)');
    }
  });

  test('Warriors toggle includes weapon variant classes', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Warriors');
    await closeSkillsMenu(page);

    const classNames = (await getTableClassNames(page)).map((n) => n.trim());
    const hasVariant = classNames.some(
      (n) => n.includes('Hero (Axe)') || n.includes('Hero (ST)') || n.includes('Paladin (BW)'),
    );
    expect(hasVariant).toBe(true);
  });

  test('toggling a group off then on again restores the same results', async ({ page }) => {
    const table = page.getByTestId('ranking-table');
    const dpsBefore = await table.locator('tbody tr td:nth-child(4)').allTextContents();

    await toggleSkillGroup(page, 'Main');
    await toggleSkillGroup(page, 'Main');
    await closeSkillsMenu(page);

    await expect(table.locator('tbody tr td:nth-child(4)')).toHaveText(dpsBefore);
  });

  test('deselecting all toggles shows empty chart', async ({ page }) => {
    await toggleSkillGroup(page, 'Main');
    await closeSkillsMenu(page);

    await expect(page.getByText('No data').first()).toBeVisible();
  });

  test('rapidly toggling groups does not crash the app', async ({ page }) => {
    await openSkillsMenu(page);
    for (const label of SKILL_GROUP_LABELS) {
      await groupMenu(page).getByRole('menuitemcheckbox', { name: label, exact: true }).click();
    }
    // Main started checked so clicking all labels turned Main off and the rest on;
    // clicking the non-Main labels again turns everything off.
    for (const label of SKILL_GROUP_LABELS.slice(1)) {
      await groupMenu(page).getByRole('menuitemcheckbox', { name: label, exact: true }).click();
    }
    await closeSkillsMenu(page);

    const table = page.getByTestId('ranking-table');
    await expect(table.locator('tbody tr td')).toContainText('No results');

    await toggleSkillGroup(page, 'Main');
    await closeSkillsMenu(page);
    expect(await table.locator('tbody tr').count()).toBeGreaterThan(0);
  });
});
