import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, clickNext, clickSideStep, expectStep, fillStep2, completeWizard, navigateToStep2 } from './helpers';

test.describe('Wizard Flow', () => {
  test.beforeEach(async ({ page }) => {
    await gotoApp(page);
    await expectStep(page, 1);
  });

  test('navigates through all steps with Simple policy', async ({ page }) => {
    await clickStart(page);
    await expectStep(page, 2);

    await fillStep2(page);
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

    await page.locator('#devName').fill('Test Developer');
    await clickNext(page);
    await expectStep(page, 8);

    await clickNext(page);
    await expectStep(page, 9);
  });

  test('navigates through all steps with GDPR policy', async ({ page }) => {
    await clickStart(page);
    await expectStep(page, 2);

    await fillStep2(page);
    await page.locator('input[type="radio"][value="3"]').check();
    await clickNext(page);
    await expectStep(page, 3);

    await page.locator('#businessAddress').fill('123 Test Street, Berlin, Germany');
    await clickNext(page);
    await expectStep(page, 4);

    await clickNext(page);
    await expectStep(page, 5);

    await clickNext(page);
    await expectStep(page, 6);

    await clickNext(page);
    await expectStep(page, 7);

    await page.locator('#devName').fill('Test Developer');
    await clickNext(page);
    await expectStep(page, 8);

    await clickNext(page);
    await expectStep(page, 9);
  });

  test('can navigate backwards via the step sidebar', async ({ page }) => {
    await clickStart(page);
    await expectStep(page, 2);

    await clickSideStep(page, 1);
    await expectStep(page, 1);

    await clickStart(page);
    await expectStep(page, 2);
  });

  test('step 2 blocks advancement without required fields', async ({ page }) => {
    await clickStart(page);

    const nextBtn = page.locator('button.card-footer-item').filter({ hasText: 'Next' });
    await expect(nextBtn).toBeDisabled();

    await page.locator('#appName').fill('My App');
    await expect(nextBtn).toBeDisabled();

    await page.locator('#appContact').fill('test@example.com');
    await expect(nextBtn).toBeEnabled();
  });

  test('step 7 blocks advancement without dev name', async ({ page }) => {
    await clickStart(page);
    await fillStep2(page);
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

    const nextBtn = page.locator('button.card-footer-item').filter({ hasText: 'Next' });
    await expect(nextBtn).toBeDisabled();

    await page.locator('#devName').fill('Test Dev');
    await expect(nextBtn).toBeEnabled();
  });

  test('sidebar disables next steps while the current step has errors', async ({ page }) => {
    await navigateToStep2(page);
    const sideItems = page.locator('.wizard-side-item');

    // Step 2 is invalid (no data yet): forward steps disabled, current/back enabled
    await expect(sideItems.nth(2)).toBeDisabled();
    await expect(sideItems.nth(3)).toBeDisabled();
    await expect(sideItems.nth(0)).toBeEnabled();

    await fillStep2(page);

    // Valid step: forward navigation unlocks
    await expect(sideItems.nth(2)).toBeEnabled();
    await expect(sideItems.nth(3)).toBeEnabled();
  });

  test('sidebar blocks jumping past missing required steps', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);
    const sideItems = page.locator('.wizard-side-item');

    await expect(sideItems.nth(7)).toBeDisabled();

    await clickSideStep(page, 7);
    await expectStep(page, 7);
    await expect(sideItems.nth(7)).toBeDisabled();

    await page.locator('#devName').fill('Test Dev');
    await expect(sideItems.nth(7)).toBeEnabled();
  });

  test('sidebar marks done, active, and upcoming steps', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);
    await clickNext(page);
    await expectStep(page, 3);

    await expect(page.locator('.wizard-side-item')).toHaveCount(9);
    await expect(page.locator('.wizard-side-item[data-step="1"]')).toHaveClass(/is-done/);
    await expect(page.locator('.wizard-side-item[data-step="2"]')).toHaveClass(/is-done/);
    await expect(page.locator('.wizard-side-item[data-step="3"]')).toHaveClass(/is-active/);
    await expect(page.locator('.wizard-side-item[data-step="4"]')).toHaveClass(/is-upcoming/);
    await expect(page.locator('.wizard-side-item[data-step="3"]')).toContainText('Policy details');
  });

  test('step 3 validation controls forward sidebar steps', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);
    await clickNext(page);
    await expectStep(page, 3);

    const appTypeStep = page.locator('.wizard-side-item[data-step="4"]');
    await page.locator('#ageOfDigitalConsent').fill('19');
    await expect(appTypeStep).toBeDisabled();
    await page.locator('#ageOfDigitalConsent').fill('18');
    await expect(appTypeStep).toBeEnabled();
  });

  test('goToStep ignores blocked and invalid targets', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);

    const result = await page.evaluate(() => {
      const app = (document.getElementById('app') as any).__vue_app__;
      const proxy = app._container._vnode.component.proxy;
      const invalid = [-1, 0, 10, 'abc', null].map((step) => proxy.canGoToStep(step));
      proxy.goToStep(8);
      return { invalid, step: proxy.wizardStep };
    });

    expect(result.invalid).toEqual([false, false, false, false, false]);
    expect(result.step).toBe(2);
    await expectStep(page, 2);
  });

  test('step 9 support footnote keeps spaces before links', async ({ page }) => {
    await completeWizard(page);

    const footnote = page.locator('.wizard-footnote.is-highlight');
    await expect(footnote).toContainText('Help out by sponsoring on GitHub');
    await expect(footnote).toContainText('sharing it, or leaving a review.');
  });

  test('start over resets data and lands on step 2', async ({ page }) => {
    await completeWizard(page);

    page.on('dialog', dialog => dialog.accept());
    await page.locator('button.link-button', { hasText: 'Start over' }).click();

    await expectStep(page, 2);
    await expect(page.locator('#appName')).toHaveValue('');
    await expect(page.locator('#appContact')).toHaveValue('');
  });
});
