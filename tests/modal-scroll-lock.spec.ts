import { test, expect } from '@playwright/test';
import { gotoApp, expectStep } from './helpers';

test('locks page scroll while a dialog is open', async ({ page }) => {
  await gotoApp(page);
  await expectStep(page, 1);

  await page.locator('#step-1 button.has-info').click();
  await expect(page.locator('#modal-faq')).toHaveClass(/is-active/);
  await expect(page.locator('body')).toHaveClass(/has-open-modal/);

  await page.locator('#modal-faq .delete').click();
  await expect(page.locator('#modal-faq')).not.toHaveClass(/is-active/);
  await expect(page.locator('body')).not.toHaveClass(/has-open-modal/);
});
