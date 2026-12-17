import { test, expect, type Page } from '@playwright/test';
import { clickNext, completeWizard, completeWizardNoTracking, expectStep, fillStep2, navigateToStep2 } from './helpers';

async function expectStep9ProgressFull(page: Page) {
  const progress = page.locator('#step-9 progress.progress');
  await expect(progress).toBeVisible();
  await expect(progress).toHaveAttribute('value', '100');
}

test.describe('Progress Bar', () => {
  test('step 2 shows progress bar', async ({ page }) => {
    await navigateToStep2(page);

    const progress = page.locator('#step-2 progress.progress');
    await expect(progress).toBeVisible();
  });

  test('progress bar value increases as wizard advances', async ({ page }) => {
    await navigateToStep2(page);

    const progress2 = page.locator('#step-2 progress.progress');
    const value2 = Number(await progress2.getAttribute('value'));

    await fillStep2(page);
    await clickNext(page);
    await expectStep(page, 3);

    const progress3 = page.locator('#step-3 progress.progress');
    const value3 = Number(await progress3.getAttribute('value'));

    expect(value3).toBeGreaterThan(value2);
  });

  test('progress bar reaches 100 on step 9', async ({ page }) => {
    await completeWizard(page);

    await expectStep9ProgressFull(page);
  });

  test('progress bar uses primary class on step 9', async ({ page }) => {
    await completeWizard(page);

    const progress = page.locator('#step-9 progress.progress');
    await expect(progress).toHaveClass(/is-primary/);
  });

  test('progress bar reaches 100 for No Tracking on step 9', async ({ page }) => {
    await completeWizardNoTracking(page);

    await expectStep9ProgressFull(page);
  });

  test('progress reflects visible steps when selecting No Tracking', async ({ page }) => {
    await navigateToStep2(page);
    const progress = page.locator('#step-2 progress.progress');

    await expect(progress).toHaveAttribute('value', '22');
    await page.locator('input[type="radio"][value="2"]').check();
    await expect(progress).toHaveAttribute('value', '29');
    await page.locator('input[type="radio"][value="1"]').check();
    await expect(progress).toHaveAttribute('value', '22');
  });
});
