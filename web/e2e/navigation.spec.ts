import { test, expect } from '@playwright/test';

test.describe('navigation', () => {
  test('nav buttons switch between all pages', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('ranking-table')).toBeVisible();

    await page.getByRole('button', { name: 'gear' }).click();
    await expect(page.getByRole('heading', { name: 'Gear Assumptions' })).toBeVisible();
    await expect(page.getByTestId('ranking-table')).not.toBeVisible();

    await page.getByRole('button', { name: 'formulas' }).click();
    await expect(page.getByRole('heading', { name: 'Damage Formulas' })).toBeVisible();

    await page.getByRole('button', { name: 'party' }).click();
    await expect(page.getByRole('heading', { name: 'Party Builder' })).toBeVisible();

    await page.getByRole('button', { name: 'rankings' }).click();
    await expect(page.getByTestId('ranking-table')).toBeVisible();
  });
});
