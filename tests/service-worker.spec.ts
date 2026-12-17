import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

test('precaches the app shell without eager review or Markdown downloads', async () => {
  const source = await readFile('public/sw.js', 'utf8');
  const registration = await readFile('src/js/swRegister.js', 'utf8');
  const precache = source.match(/const PRECACHE_URLS = \[([\s\S]*?)\];/)?.[1];

  expect(precache).toContain('"/js/boot.min.js"');
  expect(precache).toContain('"/js/themeToggle.min.js"');
  expect(precache).toContain('"/js/swRegister.min.js"');
  expect(precache).toContain('"/de/js/locale.min.js"');
  expect(precache).not.toContain('"/reviews.html"');
  expect(precache).not.toContain('"/reviews-data.json"');
  expect(precache).not.toContain('"/js/vendor/turndown.js"');
  expect(precache).not.toContain('"/images/link_preview.jpg"');
  expect(registration).not.toContain('window.location.reload');
});

test('serves the German locale root while offline', async ({ page, context }) => {
  await page.goto('/de/');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
  await page.waitForFunction(async () => Boolean(await caches.match('/de/index.html')));
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');

  await context.setOffline(true);
  await page.goto('/de/');

  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('#app')).toBeVisible();
});
