import { test, expect } from '@playwright/test';
import { gotoApp, expectStep, clickStart, openSettings, closeSettings } from './helpers';

test.describe('Theme Toggle', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page);
    await expectStep(page, 1);
    await openSettings(page);
  });

  test('theme toggle button is visible', async ({ page }) => {
    await expect(page.locator('#modal-settings button.theme-toggle')).toBeVisible();
  });

  test('theme toggle button has an accessible label', async ({ page }) => {
    const button = page.locator('#modal-settings button.theme-toggle');
    await expect(button).toHaveAttribute('type', 'button');
    await expect(button).toHaveAttribute('aria-label', /theme/i);
  });

  test('default theme is light', async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('toggles to dark mode on click', async ({ page }) => {
    await page.locator('#modal-settings button.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('toggles back to light mode on second click', async ({ page }) => {
    await page.locator('#modal-settings button.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.locator('#modal-settings button.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('theme persists after navigating steps', async ({ page }) => {
    await page.locator('#modal-settings button.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await closeSettings(page);
    await clickStart(page);
    await expectStep(page, 2);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test.describe('Settings modal', () => {
  test('switches and persists the accent', async ({ page }) => {
    await gotoApp(page);
    await page.locator('.topbar-settings').click();

    const modal = page.locator('#modal-settings');
    await expect(modal).toBeVisible();
    await expect(modal.locator('.accent-dot')).toHaveCount(3);

    await modal.locator('.accent-dot.is-violet').click();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'violet');

    await modal.locator('.delete').click();
    await expect(modal).toBeHidden();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'violet');

    await page.locator('.topbar-settings').click();
    await page.locator('#modal-settings .accent-dot.is-teal').click();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'teal');
  });
});
