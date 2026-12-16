import { test, expect } from '@playwright/test';

async function dismissWelcome(page: import('@playwright/test').Page) {
  const modal = page.locator('#welcomeModal');
  if (await modal.isVisible()) {
    await page.locator('.welcome-modal-browse').click();
  }
  await expect(modal).toBeHidden();
}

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
  await dismissWelcome(page);
  const card = page.locator('.review-card').filter({ has: page.locator('.review-author') });
  await expect(card.locator('.review-author')).toHaveText('<img src=x onerror=alert(1)>');
  await expect(card.locator('.review-timestamp')).toHaveText('<script>alert(1)</script>');
  await expect(card.locator('.review-body')).toContainText('Useful review');
  await expect(card.locator('script, [onclick], [onerror]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__reviewInjected)).not.toBe(true);
  await expect(card.locator('a.review-header')).toHaveAttribute('href', 'https://github.com/nisrulz/app-privacy-policy-generator/issues/65');
  await expect(page.locator('a.welcome-modal-cta')).toHaveAttribute('rel', 'noopener noreferrer');
});

test('allows only local review images and strips unsafe image sources', async ({ page }) => {
  await page.route('**/reviews-data.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([{
      url: '#issuecomment-7',
      author: 'reviewer',
      timestamp: '01 Jan 2026',
      body: [
        '<p>Images</p>',
        '<img src="/downloaded_images/safe.webp" alt="safe">',
        '<img src="https://evil.example/tracker.png" alt="remote">',
        '<img src="/downloaded_images/../private.webp" alt="traversal">',
        '<img src="data:image/svg+xml,<svg onload=alert(1)>" alt="data">',
        '<img src="/downloaded_images/evil.svg" alt="svg">',
      ].join(''),
    }]),
  }));

  await page.goto('/reviews.html');
  await dismissWelcome(page);

  const images = page.locator('.review-body img');
  await expect(images).toHaveCount(1);
  await expect(images).toHaveAttribute('src', '/downloaded_images/safe.webp');
  await expect(images).toHaveAttribute('alt', 'safe');
  await expect(page.locator('.review-body [onload]')).toHaveCount(0);
});

test('clicking anywhere on a review card opens the review on GitHub', async ({ page }) => {
  await page.route('**/reviews-data.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([{
      url: 'https://github.com/nisrulz/app-privacy-policy-generator/issues/65#issuecomment-1',
      author: 'reviewer',
      timestamp: '01 Jan 2026',
      body: '<p>Helpful tool with a <a href="https://example.com/inner">body link</a></p>',
    }]),
  }));

  await page.goto('/reviews.html');
  await dismissWelcome(page);

  const box = await page.locator('.review-body').boundingBox();
  await page.mouse.click(box.x + 10, box.y + 10);
  const popup = await page.waitForEvent('popup');
  expect(popup.url()).toBe('https://github.com/nisrulz/app-privacy-policy-generator/issues/65#issuecomment-1');

  // links inside the review body keep working on their own
  const [bodyLink] = await Promise.all([
    page.context().waitForEvent('page'),
    page.locator('.review-body a').click(),
  ]);
  expect(bodyLink.url()).toBe('https://example.com/inner');
});

test('topbar reviews icon links to the reviews page', async ({ page }) => {
  await page.goto('/');

  const link = page.locator('.wizard-topbar a.topbar-reviews');
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', '/reviews.html');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('aria-label', 'Reviews');
});

test('expands a compact comment fragment into the full GitHub URL', async ({ page }) => {
  await page.route('**/reviews-data.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify([{
      url: '#issuecomment-42',
      author: 'reviewer',
      timestamp: '01 Jan 2026',
      body: '<p>Helpful tool</p>',
    }]),
  }));

  await page.goto('/reviews.html');
  await dismissWelcome(page);

  await expect(page.locator('a.review-header').first()).toHaveAttribute(
    'href',
    'https://github.com/nisrulz/app-privacy-policy-generator/issues/65#issuecomment-42',
  );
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
  await dismissWelcome(page);
  await page.locator('#searchInput').fill('no match');
  await expect(page.locator('#noResults')).toBeVisible();
  await expect(page.locator('#pagination')).not.toBeVisible();
  await expect(page.locator('#pageInfo')).toHaveText('0 / 0');
});

test('reports a failed reviews request without injecting markup', async ({ page }) => {
  await page.route('**/reviews-data.json', (route) => route.fulfill({ status: 500, body: '<script>alert(1)</script>' }));
  await page.goto('/reviews.html');
  await dismissWelcome(page);

  await expect(page.locator('.loading')).toHaveText('Failed to load reviews.');
  await expect(page.locator('#reviewContainer script')).toHaveCount(0);
});

test('welcome modal shows on first visit and stays hidden for a month after closing', async ({ page }) => {
  await page.goto('/reviews.html');
  const modal = page.locator('#welcomeModal');
  await expect(modal).toBeVisible();
  await expect(page.locator('a.welcome-modal-cta')).toHaveAttribute('href', 'https://github.com/nisrulz/app-privacy-policy-generator/issues/65');

  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();

  await page.reload();
  await expect(modal).toBeHidden();
});

test('welcome modal reappears after the one-month expiry', async ({ page }) => {
  const monthAgo = Date.now() - 31 * 24 * 60 * 60 * 1000;
  await page.addInitScript((ts) => localStorage.setItem('reviewsWelcomeDismissedAt', String(ts)), monthAgo);
  await page.goto('/reviews.html');

  await expect(page.locator('#welcomeModal')).toBeVisible();
});

test('escape key closes the welcome modal', async ({ page }) => {
  await page.goto('/reviews.html');
  await expect(page.locator('#welcomeModal')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.locator('#welcomeModal')).toBeHidden();
});

test('welcome modal traps Tab focus and returns focus to the search input', async ({ page }) => {
  await page.goto('/reviews.html');
  const modal = page.locator('#welcomeModal');
  const browse = page.locator('.welcome-modal-browse');
  const cta = page.locator('.welcome-modal-cta');
  await expect(modal).toBeVisible();
  await expect(browse).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(cta).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(browse).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(page.locator('#searchInput')).toBeFocused();
});

test('browse button closes the welcome modal and remembers dismissal', async ({ page }) => {
  await page.goto('/reviews.html');
  await expect(page.locator('#welcomeModal')).toBeVisible();

  await page.locator('.welcome-modal-browse').click();
  await expect(page.locator('#welcomeModal')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('reviewsWelcomeDismissedAt'))).not.toBeNull();

  await page.reload();
  await expect(page.locator('#welcomeModal')).toBeHidden();
});
