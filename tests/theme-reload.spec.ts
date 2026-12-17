import { test, expect } from '@playwright/test';
import { gotoApp, openSettings } from './helpers';

test.describe('Theme persistence across page reload', () => {
  test('dark theme persists after page reload', async ({ page }) => {
    await gotoApp(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Toggle to dark
    await openSettings(page);
    await page.locator('#modal-settings button.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Reload and verify
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('light theme persists after page reload', async ({ page }) => {
    await gotoApp(page);
    // Toggle to dark then back to light
    await openSettings(page);
    await page.locator('#modal-settings button.theme-toggle').click();
    await page.locator('#modal-settings button.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Reload and verify
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('theme toggle icon swaps between moon and sun', async ({ page }) => {
    await gotoApp(page);
    await openSettings(page);
    const btn = page.locator('#modal-settings button.theme-toggle');
    const moon = btn.locator('.theme-icon-moon');
    const sun = btn.locator('.theme-icon-sun');
    // Default is light: moon shown, sun hidden
    await expect(moon).toBeVisible();
    await expect(sun).toBeHidden();
    await btn.click();
    await expect(sun).toBeVisible();
    await expect(moon).toBeHidden();
    await btn.click();
    await expect(moon).toBeVisible();
    await expect(sun).toBeHidden();
  });
});
