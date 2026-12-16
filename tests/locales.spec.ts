import { test, expect } from '@playwright/test';
import { gotoApp, expectStep, clickStart, clickSideStep } from './helpers';

async function openLocaleMenu(page: import('@playwright/test').Page) {
  await page.locator('.locale-trigger').click();
  await expect(page.locator('.locale-menu')).toBeVisible();
}

async function selectLocale(page: import('@playwright/test').Page, code: string) {
  await openLocaleMenu(page);
  await Promise.all([
    page.waitForURL((url) => url.pathname === (code === 'en' ? '/' : `/${code}/`)),
    page.locator('.locale-option').filter({ hasText: code.toUpperCase() }).click(),
  ]);
}

test.describe('Locale Switching', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page);
    await expectStep(page, 1);
  });

  test('locale dropdown is visible on step 1', async ({ page }) => {
    await expect(page.locator('.locale-trigger')).toBeVisible();
  });

  test('switching locale changes UI labels', async ({ page }) => {
    const currentLocale = await page.locator('html').getAttribute('lang');
    const codes = await page.evaluate(() =>
      (window as any).availableLocalesJsonArray.map((option: { code: string }) => option.code)
    );
    const targetLocale = codes.find((value: string) => value !== currentLocale);
    expect(targetLocale, 'a second locale should be available').toBeTruthy();

    const before = (await page.locator('#step-1').innerText()).trim();

    await selectLocale(page, targetLocale!);

    await expect(page.locator('html')).toHaveAttribute('lang', targetLocale!);
    const after = (await page.locator('#step-1').innerText()).trim();
    expect(after).not.toBe(before);
  });

  test('locale persists after navigating to step 2', async ({ page }) => {
    const currentLocale = await page.locator('html').getAttribute('lang');
    const codes = await page.evaluate(() =>
      (window as any).availableLocalesJsonArray.map((option: { code: string }) => option.code)
    );
    const targetLocale = codes.find((value: string) => value !== currentLocale);
    expect(targetLocale, 'a second locale should be available').toBeTruthy();

    await selectLocale(page, targetLocale!);

    await clickStart(page);
    await expectStep(page, 2);
    await clickSideStep(page, 1);
    await expectStep(page, 1);

    await openLocaleMenu(page);
    await expect(page.locator('.locale-option.is-current')).toHaveText(new RegExp(targetLocale!, 'i'));
  });
});
