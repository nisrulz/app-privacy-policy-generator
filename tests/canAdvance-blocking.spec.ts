import { test, expect, type Page } from '@playwright/test';
import { gotoApp, clickStart, clickNext, expectStep, navigateToStep2 } from './helpers';

const disabledNext = (page: Page) =>
  page.locator('.card-footer-item').filter({ hasText: 'Next' });

const clickDisabledNext = (page: Page) =>
  disabledNext(page).evaluate((button: HTMLButtonElement) => button.click());

test.describe('canAdvance blocking behavior', () => {
  test('clicking Next on step 2 with empty fields does not advance', async ({ page }) => {
    await navigateToStep2(page);
    await clickDisabledNext(page);
    await expectStep(page, 2);
  });

  test('clicking Next on step 2 with only appName filled does not advance', async ({ page }) => {
    await navigateToStep2(page);
    await page.locator('#appName').fill('Test App');
    await clickDisabledNext(page);
    await expectStep(page, 2);
  });

  test('clicking Next on step 2 with only contact filled does not advance', async ({ page }) => {
    await navigateToStep2(page);
    await page.locator('#appContact').fill('test@example.com');
    await clickDisabledNext(page);
    await expectStep(page, 2);
  });

  test('clicking Next on step 7 with Individual and empty devName does not advance', async ({ page }) => {
    await navigateToStep2(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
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
    await page.locator('input[type="radio"][value="Individual"]').check();
    await clickDisabledNext(page);
    await expectStep(page, 7);
  });

  test('clicking Next on step 7 with Company and empty companyName does not advance', async ({ page }) => {
    await navigateToStep2(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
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
    await page.locator('input[type="radio"][value="Company"]').check();
    await clickDisabledNext(page);
    await expectStep(page, 7);
  });

  test('Next button is disabled when canAdvance is false', async ({ page }) => {
    await navigateToStep2(page);
    await expect(disabledNext(page)).toBeDisabled();
  });

  test('Next button is enabled when fields are filled', async ({ page }) => {
    await navigateToStep2(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await expect(disabledNext(page)).toBeEnabled();
  });
});
