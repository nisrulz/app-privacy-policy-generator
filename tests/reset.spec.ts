import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, expectStep, navigateToStep2 } from './helpers';

test('cancelling start over keeps the current step and input', async ({ page }) => {
  await navigateToStep2(page);
  await page.locator('#appName').fill('Temporary App');
  await page.locator('#appContact').fill('keep@example.com');

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.locator('.wizard-progress-row button').click();

  await expectStep(page, 2);
  await expect(page.locator('#appName')).toHaveValue('Temporary App');
  await expect(page.locator('#appContact')).toHaveValue('keep@example.com');
});

test('start over clears the saved input and returns to step 2', async ({ page }) => {
  await gotoApp(page);
  await clickStart(page);
  await expectStep(page, 2);
  await page.locator('#appName').fill('Temporary App');
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('appPrivacyPolicyState') || ''))
    .toContain('Temporary App');

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.wizard-progress-row button').click();
  await expectStep(page, 2);
  await expect(page.locator('#appName')).toHaveValue('');
  await expect(page.locator('#appContact')).toHaveValue('');
});
