import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, expectStep } from './helpers';

test('start over clears the saved input and returns to step 1', async ({ page }) => {
  await gotoApp(page);
  await clickStart(page);
  await expectStep(page, 2);
  await page.locator('#appName').fill('Temporary App');
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('appPrivacyPolicyState') || ''))
    .toContain('Temporary App');

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.wizard-progress-row button').click();
  await expectStep(page, 1);

  await clickStart(page);
  await expectStep(page, 2);
  await expect(page.locator('#appName')).toHaveValue('');
});
