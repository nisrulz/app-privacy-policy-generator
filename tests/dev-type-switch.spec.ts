import { test, expect } from '@playwright/test';
import { navigateToStep7 } from './helpers';

test.describe('Company/Individual switch mid-step 7', () => {
  test('switching from Company to Individual shows dev name and hides company name', async ({ page }) => {
    await navigateToStep7(page);

    await page.locator('input[type="radio"][value="Company"]').check();
    await expect(page.locator('#companyName')).toBeVisible();
    await expect(page.locator('#devName')).not.toBeVisible();

    await page.locator('input[type="radio"][value="Individual"]').check();
    await expect(page.locator('#devName')).toBeVisible();
    await expect(page.locator('#companyName')).not.toBeVisible();
  });

  test('switching from Individual to Company shows company name and hides dev name', async ({ page }) => {
    await navigateToStep7(page);

    await page.locator('input[type="radio"][value="Individual"]').check();
    await expect(page.locator('#devName')).toBeVisible();
    await expect(page.locator('#companyName')).not.toBeVisible();

    await page.locator('input[type="radio"][value="Company"]').check();
    await expect(page.locator('#companyName')).toBeVisible();
    await expect(page.locator('#devName')).not.toBeVisible();
  });
});
