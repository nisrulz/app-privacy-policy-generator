import { test, expect } from '@playwright/test';
import { clickNext, clickSideStep, completeWizard, expectStep } from './helpers';

test.describe('Policy type switching mid-wizard', () => {
  test('switching from Simple to GDPR changes which modal appears at step 9', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();
    await expect(page.locator('#privacy_simple_content')).toBeVisible();

    await page.locator('.modal.is-active button.delete[aria-label="close"]').click();
    await expect(page.locator('.modal.is-active')).toBeHidden();

    await clickSideStep(page, 2);
    await expectStep(page, 2);

    await page.locator('input[type="radio"][value="3"]').check();
    await clickNext(page);
    await expectStep(page, 3);
    await page.locator('#businessAddress').fill('123 EU Street');
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 5);
    await clickNext(page);
    await expectStep(page, 6);
    await clickNext(page);
    await expectStep(page, 7);
    await clickNext(page);
    await expectStep(page, 8);
    await clickNext(page);
    await expectStep(page, 9);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();
    await expect(page.locator('#privacy_gdpr_content')).toBeVisible();
  });

  test('switching from Simple to No Tracking changes modal at step 9', async ({ page }) => {
    await completeWizard(page);

    await clickSideStep(page, 2);
    await expectStep(page, 2);

    await page.locator('input[type="radio"][value="2"]').check();
    await clickNext(page);
    await expectStep(page, 3);
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 6);
    await clickNext(page);
    await expectStep(page, 7);
    await clickNext(page);
    await expectStep(page, 9);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();
    await expect(page.locator('#privacy_notrack_content')).toBeVisible();
  });
});
