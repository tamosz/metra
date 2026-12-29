import { test, expect } from '@playwright/test';

test.describe('dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('loads with ranking table, chart, and CSV export visible', async ({ page }) => {
    await expect(page.getByTestId('ranking-table')).toBeVisible();
    await expect(page.getByTestId('dps-chart').locator('svg')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
  });

  test('buff toggle changes DPS values', async ({ page }) => {
    const firstDpsCell = page.getByTestId('ranking-table').locator('tbody tr:first-child td:nth-child(4)');
    const firstDpsBefore = (await firstDpsCell.textContent())?.trim() ?? '';

    // Turn off SE
    await page.getByRole('button', { name: 'SE', exact: true }).click();

    await expect(firstDpsCell).not.toHaveText(firstDpsBefore);
  });

  test('rankings sorted by DPS descending', async ({ page }) => {
    const table = page.getByTestId('ranking-table');
    const dpsTexts = await table.locator('tbody tr td:nth-child(4)').allTextContents();
    const dpsValues = dpsTexts.map((t) => Number(t.replace(/[^0-9]/g, '')));

    for (let i = 1; i < dpsValues.length; i++) {
      expect(dpsValues[i]).toBeLessThanOrEqual(dpsValues[i - 1]);
    }
  });

  test('chart bar count matches table row count', async ({ page }) => {
    const table = page.getByTestId('ranking-table');
    const rowCount = await table.locator('tbody tr').count();

    const chart = page.getByTestId('dps-chart');
    await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(rowCount);
  });

  test('KB toggle changes DPS values', async ({ page }) => {
    const firstDpsCell = page.getByTestId('ranking-table').locator('tbody tr:first-child td:nth-child(4)');
    const firstDpsBefore = (await firstDpsCell.textContent())?.trim() ?? '';

    // Enable KB modeling
    await page.getByRole('button', { name: 'KB', exact: true }).click();

    await expect(firstDpsCell).not.toHaveText(firstDpsBefore);
  });

  test('element toggle cycles through states and affects DPS', async ({ page }) => {
    const holyButton = page.getByRole('button', { name: 'Ho', exact: true });
    await expect(holyButton).toBeVisible();

    const table = page.getByTestId('ranking-table');
    const dpsBefore = await table.locator('tbody tr td:nth-child(4)').allTextContents();

    // Click to set Holy weak (1.5x)
    await holyButton.click();
    await expect(holyButton).toHaveClass(/emerald/);

    // Click again to set Holy strong (0.5x)
    await holyButton.click();
    await expect(holyButton).toHaveClass(/red/);

    // Click again to reset to neutral
    await holyButton.click();
    await expect(holyButton).not.toHaveClass(/emerald|red/);

    // Wait for animated values to settle back to baseline
    await expect(table.locator('tbody tr td:nth-child(4)')).toHaveText(dpsBefore);
  });
});
