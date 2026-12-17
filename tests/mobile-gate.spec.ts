import { test, expect } from '@playwright/test';
import { gotoApp, expectStep } from './helpers';

test.describe('Mobile gate', () => {
  test('shows the small-screen gate on phone and portrait tablet viewports', async ({ page }) => {
    for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(viewport);
      await gotoApp(page);

      await expect(page.locator('.mobile-screen')).toBeVisible();
      await expect(page.locator('.wizard-sheet')).toBeHidden();
      await expect(page.locator('.mobile-screen-headline')).toContainText('This app works best on a desktop or tablet');
    }
  });

  test('does not download the app bundle or show the spinner on phones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const appScripts: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path === '/js/vendor/vue.global.prod.js' || path === '/js/main.min.js') {
        appScripts.push(path);
      }
    });

    await gotoApp(page);

    await expect(page.locator('.mobile-screen')).toBeVisible();
    await expect(page.locator('.boot-spinner')).toBeHidden();
    expect(appScripts).toEqual([]);
  });

  test('renders the wizard on desktop and landscape tablet viewports', async ({ page }) => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 1024, height: 768 }]) {
      await page.setViewportSize(viewport);
      await gotoApp(page);

      await expect(page.locator('.mobile-screen')).toBeHidden();
      await expectStep(page, 1);
    }
  });

  test('switches live when the viewport crosses the threshold', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoApp(page);
    await expectStep(page, 1);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.mobile-screen')).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    await expectStep(page, 1);
  });

  test('reviews page does not download its script on phones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const scripts: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path === '/js/reviewsMain.min.js') scripts.push(path);
    });

    await page.goto('/reviews.html');
    await expect(page.locator('.mobile-screen')).toBeVisible();
    expect(scripts).toEqual([]);
  });

  test('reviews page shows the gate on phones and the sheet on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/reviews.html');
    await expect(page.locator('.page')).toBeVisible();
    await expect(page.locator('.mobile-screen')).toBeHidden();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.mobile-screen')).toBeVisible();
    await expect(page.locator('.mobile-screen-headline')).toContainText('This app works best on a desktop or tablet');
    await expect(page.locator('.page')).toBeHidden();

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.page')).toBeVisible();
    await expect(page.locator('.mobile-screen')).toBeHidden();
  });

  test('reviews page loads reviews when a phone-sized load widens to desktop', async ({ page }) => {
    await page.route('**/reviews-data.json', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([{
        url: '#issuecomment-1',
        author: 'reviewer',
        timestamp: '01 Jan 2026',
        body: '<p>Helpful tool</p>',
      }]),
    }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/reviews.html');

    await expect(page.locator('.mobile-screen')).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.page')).toBeVisible();
    await expect(page.locator('.review-card')).toBeVisible();
    await expect(page.locator('.review-author')).toHaveText('reviewer');
  });
});
