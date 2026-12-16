import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('applies security headers to clean hosting routes', async () => {
  const config = JSON.parse(await readFile('firebase.json', 'utf8'));
  const globalHeaders = config.hosting.headers.find((entry: any) => entry.source === '**').headers;
  const headers = Object.fromEntries(globalHeaders.map((header: any) => [header.key, header.value]));

  expect(headers['Content-Security-Policy']).toContain("base-uri 'none'");
  expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
  expect(headers['Content-Security-Policy']).toContain("script-src-attr 'none'");
  expect(headers['Content-Security-Policy']).not.toContain("'unsafe-inline'");
  expect(headers['X-Content-Type-Options']).toBe('nosniff');
  expect(headers['X-Frame-Options']).toBe('DENY');
  expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['Permissions-Policy']).toContain('camera=()');
  expect(headers['Strict-Transport-Security']).toContain('max-age=31536000');
  expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin');
  expect(headers['Cross-Origin-Resource-Policy']).toBe('same-origin');
  expect(headers['X-Permitted-Cross-Domain-Policies']).toBe('none');

  const reviewsEntry = config.hosting.headers.find((entry: any) => entry.source === '/reviews.html');
  const reviewsHeaders = Object.fromEntries(reviewsEntry.headers.map((header: any) => [header.key, header.value]));
  expect(reviewsHeaders['Content-Security-Policy']).toContain("script-src 'self'");
  expect(reviewsHeaders['Content-Security-Policy']).not.toContain("'unsafe-eval'");
  expect(reviewsHeaders['Content-Security-Policy']).toContain("form-action 'none'");

  const htmlEntry = config.hosting.headers.find((entry: any) => entry.regex);
  expect(htmlEntry.headers).toContainEqual({ key: 'Cache-Control', value: 'no-cache, no-transform' });
  const imageEntry = config.hosting.headers.find(
    (entry: any) => entry.source === '**/*.{webp,png,svg,jpg,jpeg,ico}'
  );
  expect(imageEntry.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=86400' });
  expect(config.hosting.ignore).toContain('tmp/**');
});

test('generated pages use external scripts and valid document structure', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('script:not([src])')).toHaveCount(0);
  await expect(page.locator('[onclick], [onerror], [onload]')).toHaveCount(0);
  await expect(page.locator('[v-html]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.getAttribute('data-markdown-src'))).toMatch(/\?v=[a-f0-9]+$/);
  expect(await page.evaluate(() => document.documentElement.contains(document.head))).toBe(true);
  expect(await page.evaluate(() => document.documentElement.contains(document.body))).toBe(true);
});

test('serves the reviews page under the production CSP without violations', async ({ page }) => {
  const config = JSON.parse(await readFile('firebase.json', 'utf8'));
  const csp = config.hosting.headers
    .find((entry: any) => entry.source === '/reviews.html')
    .headers.find((header: any) => header.key === 'Content-Security-Policy').value;

  await page.addInitScript(() => {
    (window as any).__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      (window as any).__cspViolations.push(event.violatedDirective + ' ' + event.blockedURI);
    });
  });
  await page.route('**/reviews-data.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([{ url: 'https://github.com/nisrulz/app-privacy-policy-generator/issues/65', author: 'reviewer', timestamp: '01 Jan 2026', body: '<p>Helpful tool</p>' }]),
  }));
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
  });

  await page.goto('/reviews.html');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.review-card').first()).toBeVisible();

  const violations = await page.evaluate(() => (window as any).__cspViolations);
  expect(violations, JSON.stringify(violations)).toEqual([]);
});

test('serves the app under the production CSP without violations', async ({ page }) => {
  const config = JSON.parse(await readFile('firebase.json', 'utf8'));
  const csp = config.hosting.headers
    .find((entry: any) => entry.source === '**')
    .headers.find((header: any) => header.key === 'Content-Security-Policy').value;

  await page.addInitScript(() => {
    (window as any).__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      (window as any).__cspViolations.push(event.violatedDirective + ' ' + event.blockedURI);
    });
  });

  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
  });

  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.locator('button.start-btn').click();
  await page.locator('#appName').fill('CSP App');
  await page.locator('#appContact').fill('csp@example.com');
  await page.locator('button.card-footer-item').filter({ hasText: 'Next' }).click();
  await expect(page.locator('#step-3')).toBeVisible();

  expect(await page.evaluate(() => (window as any).__cspViolations)).toEqual([]);
});
