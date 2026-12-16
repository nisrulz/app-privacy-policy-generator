import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, clickNext, clickSideStep, expectStep, fillStep2, completeWizard, navigateToStep2 } from './helpers';

test.describe('Wizard Flow', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page);
    await expectStep(page, 1);
  });

  test('navigates through all steps with Simple policy', async ({ page }) => {
    await clickStart(page);
    await expectStep(page, 2);

    await fillStep2(page);
    await clickNext(page);
    await expectStep(page, 3);

    await clickNext(page);
    await expectStep(page, 4);

    await clickNext(page);
    await expectStep(page, 5);

    await clickNext(page);
    await expectStep(page, 6);

    await clickNext(page);
    await expectStep(page, 7);

    await page.locator('#devName').fill('Test Developer');
    await clickNext(page);
    await expectStep(page, 8);

    await clickNext(page);
    await expectStep(page, 9);
  });

  test('navigates through all steps with GDPR policy', async ({ page }) => {
    await clickStart(page);
    await expectStep(page, 2);

    await fillStep2(page);
    await page.locator('input[type="radio"][value="3"]').check();
    await clickNext(page);
    await expectStep(page, 3);

    await page.locator('#businessAddress').fill('123 Test Street, Berlin, Germany');
    await clickNext(page);
    await expectStep(page, 4);

    await clickNext(page);
    await expectStep(page, 5);

    await clickNext(page);
    await expectStep(page, 6);

    await clickNext(page);
    await expectStep(page, 7);

    await page.locator('#devName').fill('Test Developer');
    await clickNext(page);
    await expectStep(page, 8);

    await clickNext(page);
    await expectStep(page, 9);
  });

  test('can navigate backwards via the step sidebar', async ({ page }) => {
    await clickStart(page);
    await expectStep(page, 2);

    await clickSideStep(page, 1);
    await expectStep(page, 1);

    await clickStart(page);
    await expectStep(page, 2);
  });

  test('step 2 blocks advancement without required fields', async ({ page }) => {
    await clickStart(page);

    const nextBtn = page.locator('button.card-footer-item').filter({ hasText: 'Next' });
    await expect(nextBtn).toBeDisabled();

    await page.locator('#appName').fill('My App');
    await expect(nextBtn).toBeDisabled();

    await page.locator('#appContact').fill('test@example.com');
    await expect(nextBtn).toBeEnabled();
  });

  test('step 7 blocks advancement without dev name', async ({ page }) => {
    await clickStart(page);
    await fillStep2(page);
    await clickNext(page);
    await expectStep(page, 3);

    await clickNext(page);
    await expectStep(page, 4);

    await clickNext(page);
    await expectStep(page, 5);

    await clickNext(page);
    await expectStep(page, 6);

    await clickNext(page);
    await expectStep(page, 7);

    const nextBtn = page.locator('button.card-footer-item').filter({ hasText: 'Next' });
    await expect(nextBtn).toBeDisabled();

    await page.locator('#devName').fill('Test Dev');
    await expect(nextBtn).toBeEnabled();
  });

  test('sidebar disables next steps while the current step has errors', async ({ page }) => {
    await navigateToStep2(page);
    const sideItems = page.locator('.wizard-side-item');

    // Step 2 is invalid (no data yet): forward steps disabled, current/back enabled
    await expect(sideItems.nth(2)).toBeDisabled();
    await expect(sideItems.nth(3)).toBeDisabled();
    await expect(sideItems.nth(0)).toBeEnabled();

    await fillStep2(page);

    // Valid step: forward navigation unlocks
    await expect(sideItems.nth(2)).toBeEnabled();
    await expect(sideItems.nth(3)).toBeEnabled();
  });

  test('sidebar blocks jumping past missing required steps', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);
    const sideItems = page.locator('.wizard-side-item');

    await expect(sideItems.nth(7)).toBeDisabled();

    await clickSideStep(page, 7);
    await expectStep(page, 7);
    await expect(sideItems.nth(7)).toBeDisabled();

    await page.locator('#devName').fill('Test Dev');
    await expect(sideItems.nth(7)).toBeEnabled();
  });

  test('start over resets data and lands on step 2', async ({ page }) => {
    await completeWizard(page);

    page.on('dialog', dialog => dialog.accept());
    await page.locator('button.link-button', { hasText: 'Start over' }).click();

    await expectStep(page, 2);
    await expect(page.locator('#appName')).toHaveValue('');
    await expect(page.locator('#appContact')).toHaveValue('');
  });
});
