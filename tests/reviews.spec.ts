import { test, expect } from '@playwright/test';

test('renders review metadata as text and sanitizes review markup', async ({ page }) => {
  await page.route('**/reviews-data.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([{
      url: 'javascript:alert(1)',
      author: '<img src=x onerror=alert(1)>',
      timestamp: '<script>alert(1)</script>',
      body: '<p onclick="alert(1)">Useful <strong>review</strong></p><script>window.__reviewInjected=true</script>',
    }]),
  }));

  await page.goto('/reviews.html');
  const card = page.locator('.review-card').filter({ has: page.locator('.review-author') });
  await expect(card.locator('.review-author')).toHaveText('<img src=x onerror=alert(1)>');
  await expect(card.locator('.review-timestamp')).toHaveText('<script>alert(1)</script>');
  await expect(card.locator('.review-body')).toContainText('Useful review');
  await expect(card.locator('script, [onclick], [onerror]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__reviewInjected)).not.toBe(true);
  await expect(card.locator('a.review-header')).toHaveAttribute('href', 'https://github.com/nisrulz/app-privacy-policy-generator/issues/65');
  await expect(page.locator('a.header-card')).toHaveAttribute('rel', 'noopener noreferrer');
});

test('shows a clean empty state after filtering', async ({ page }) => {
  await page.route('**/reviews-data.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([{
      url: 'https://github.com/nisrulz/app-privacy-policy-generator/issues/65#issuecomment-1',
      author: 'reviewer',
      timestamp: '01 Jan 2026',
      body: '<p>Helpful tool</p>',
    }]),
  }));

  await page.goto('/reviews.html');
  await page.locator('#searchInput').fill('no match');
  await expect(page.locator('#noResults')).toBeVisible();
  await expect(page.locator('#pagination')).not.toBeVisible();
  await expect(page.locator('#pageInfo')).toHaveText('0 / 0');
});

test('reports a failed reviews request without injecting markup', async ({ page }) => {
  await page.route('**/reviews-data.json', (route) => route.fulfill({ status: 500, body: '<script>alert(1)</script>' }));
  await page.goto('/reviews.html');

  await expect(page.locator('.loading')).toHaveText('Failed to load reviews.');
  await expect(page.locator('#reviewContainer script')).toHaveCount(0);
});
