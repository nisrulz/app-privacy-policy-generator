import { test, expect } from '@playwright/test';
import { clickNext, expectStep, navigateToStep6 } from './helpers';

test.describe('Platform text combinations', () => {
  test('web-only shows web browsers text in policy', async ({ page }) => {
    await navigateToStep6(page);
    await page.locator('label[for="platform-android"]').click();
    await page.locator('label[for="platform-web"]').click();
    await clickNext(page);
    await expectStep(page, 7);
    await page.locator('#devName').fill('John Doe');
    await clickNext(page);
    await expectStep(page, 8);
    await clickNext(page);
    await expectStep(page, 9);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.modal.is-active')).toBeVisible();
    const content = await page.locator('#privacy_simple_content').innerText();
    expect(content).toContain('web browsers');
  });

  test('multiple platforms joined with commas and conjunction', async ({ page }) => {
    await navigateToStep6(page);
    await page.locator('label[for="platform-android"]').click();
    await page.locator('label[for="platform-ios"]').click();
    await page.locator('label[for="platform-web"]').click();
    await clickNext(page);
    await expectStep(page, 7);
    await page.locator('#devName').fill('John Doe');
    await clickNext(page);
    await expectStep(page, 8);
    await clickNext(page);
    await expectStep(page, 9);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.modal.is-active')).toBeVisible();
    const content = await page.locator('#privacy_simple_content').innerText();
    expect(content).toContain('mobile devices');
    expect(content).toContain('web browsers');
  });
});
