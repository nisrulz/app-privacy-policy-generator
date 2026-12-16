import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, clickNext, clickSideStep, expectStep, completeWizardNoTracking } from './helpers';

test.describe('No Tracking Flow', () => {
  test('navigates full wizard with No Tracking policy', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('NoTrack App');
    await page.locator('#appContact').fill('notrack@example.com');
    await page.locator('input[type="radio"][value="2"]').check();
    await clickNext(page);
    await expectStep(page, 3);

    await clickNext(page);
    await expectStep(page, 4);

    await clickNext(page);
    await expectStep(page, 6);

    await clickNext(page);
    await expectStep(page, 7);

    await page.locator('#devName').fill('NoTrack Dev');
    await clickNext(page);
    await expectStep(page, 9);
  });

  test('No Tracking skips Data and Services steps and returns to Policy owner', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await page.locator('input[type="radio"][value="2"]').check();
    await clickNext(page);
    await expectStep(page, 3);
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 6);
    await expect(page.locator('#step-5')).not.toBeVisible();
    await clickNext(page);
    await expectStep(page, 7);
    await page.locator('#devName').fill('Test Dev');
    await clickNext(page);
    await expectStep(page, 9);
    await expect(page.locator('#step-8')).not.toBeVisible();

    await clickSideStep(page, 7);
    await expectStep(page, 7);
  });

  test('No Tracking hides skipped steps in the sidebar', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await page.locator('input[type="radio"][value="2"]').check();

    await expect(page.locator('.wizard-side-item')).toHaveCount(7);
    await expect(page.locator('.wizard-side-item[data-step="5"]')).toHaveCount(0);
    await expect(page.locator('.wizard-side-item[data-step="8"]')).toHaveCount(0);
  });

  test('No Tracking back navigation skips hidden steps', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await page.locator('input[type="radio"][value="2"]').check();
    await clickNext(page);
    await expectStep(page, 3);
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 6);

    await clickSideStep(page, 4);
    await expectStep(page, 4);

    await clickNext(page);
    await expectStep(page, 6);
    await clickNext(page);
    await expectStep(page, 7);
    await page.locator('#devName').fill('John Doe');
    await clickNext(page);
    await expectStep(page, 9);

    await clickSideStep(page, 7);
    await expectStep(page, 7);
  });

  test('step 3 hides PID info field for No Tracking', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await page.locator('input[type="radio"][value="2"]').check();
    await clickNext(page);
    await expectStep(page, 3);

    await expect(page.locator('#pidInfoIn')).not.toBeVisible();
  });

  test('Data step is skipped for No Tracking', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await page.locator('input[type="radio"][value="2"]').check();
    await clickNext(page);
    await expectStep(page, 3);
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 6);

    await expect(page.locator('#step-5')).not.toBeVisible();
    await expect(page.locator('#locationcheckbox')).not.toBeVisible();
    await expect(page.locator('#aicheckbox')).not.toBeVisible();
    await expect(page.locator('#datadeletioncheckbox')).not.toBeVisible();
  });

  test('opens No Tracking privacy policy modal', async ({ page }) => {
    await completeWizardNoTracking(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    const content = page.locator('#privacy_notrack_content');
    await expect(content).toBeVisible();
    const text = await content.textContent();
    expect(text).toContain('Test App');
    expect(text).toContain('test@example.com');
  });

  test('No Tracking privacy policy has HTML and Markdown export', async ({ page }) => {
    await completeWizardNoTracking(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    await expect(page.locator('.modal.is-active').getByRole('button', { name: 'HTML' })).toBeVisible();
    await expect(page.locator('.modal.is-active').getByRole('button', { name: 'Markdown' })).toBeVisible();
  });

  test('No Tracking policy skips third-party service selection', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await page.locator('input[type="radio"][value="2"]').check();
    await clickNext(page);
    await expectStep(page, 3);
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 6);
    await clickNext(page);
    await expectStep(page, 7);
    await page.locator('#devName').fill('Test Dev');
    await clickNext(page);
    await expectStep(page, 9);

    await expect(page.locator('#step-8')).not.toBeVisible();
  });
});
