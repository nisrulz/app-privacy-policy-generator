import { test, expect } from '@playwright/test';
import { gotoApp, expectStep, clickStart } from './helpers';

test.describe('Locale Switching', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page);
    await expectStep(page, 1);
  });

  test('locale dropdown is visible on step 1', async ({ page }) => {
    const dropdown = page.locator('select.locale-dropdown');
    await expect(dropdown).toBeVisible();
  });

  test('switching locale changes UI labels', async ({ page }) => {
    const dropdown = page.locator('select.locale-dropdown');
    const currentLocale = await page.locator('html').getAttribute('lang');
    const values = await dropdown.locator('option').evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLOptionElement).value)
    );
    const targetLocale = values.find((value) => value !== currentLocale);
    expect(targetLocale, 'a second locale should be available').toBeTruthy();

    const before = (await page.locator('#step-1').innerText()).trim();

    await Promise.all([
      page.waitForURL((url) => url.pathname === (targetLocale === 'en' ? '/' : `/${targetLocale}/`)),
      dropdown.selectOption(targetLocale!),
    ]);

    await expect(page.locator('html')).toHaveAttribute('lang', targetLocale!);
    const after = (await page.locator('#step-1').innerText()).trim();
    expect(after).not.toBe(before);
  });

  test('locale persists after navigating to step 2', async ({ page }) => {
    const dropdown = page.locator('select.locale-dropdown');
    const currentLocale = await page.locator('html').getAttribute('lang');
    const values = await dropdown.locator('option').evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLOptionElement).value)
    );
    const targetLocale = values.find((value) => value !== currentLocale);
    expect(targetLocale, 'a second locale should be available').toBeTruthy();

    await Promise.all([
      page.waitForURL((url) => url.pathname === (targetLocale === 'en' ? '/' : `/${targetLocale}/`)),
      dropdown.selectOption(targetLocale!),
    ]);

    await clickStart(page);
    await expectStep(page, 2);
    await page.locator('#step-2 button.card-footer-item').first().click();
    await expectStep(page, 1);

    await expect(dropdown).toHaveValue(targetLocale!);
  });
});
