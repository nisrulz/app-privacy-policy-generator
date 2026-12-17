import { test, expect, type Page } from '@playwright/test';
import { navigateToStep2, clickStart, clickNext, clickSideStep, expectStep, fillStep2 } from './helpers';

async function fillPersistedStep2(page: Page, policyValue: number) {
  await fillStep2(page, 'Persisted App', 'persist@example.com');
  await page.locator(`input[type="radio"][value="${policyValue}"]`).check();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('appPrivacyPolicyState') || ''))
    .toContain(`"typeOfPolicyInt":${policyValue}`);
}

test.describe('Wizard state persistence', () => {
  test('restores form input after a reload', async ({ page }) => {
    await navigateToStep2(page);
    await fillPersistedStep2(page, 3);

    await page.reload();
    await expectStep(page, 2);

    await expect(page.locator('#appName')).toHaveValue('Persisted App');
    await expect(page.locator('#appContact')).toHaveValue('persist@example.com');
    await expect(page.locator('input[type="radio"][value="3"]')).toBeChecked();
  });

  test('restores form input after a locale switch', async ({ page }) => {
    await navigateToStep2(page);
    await fillPersistedStep2(page, 3);

    await clickSideStep(page, 1);
    await expectStep(page, 1);
    await page.locator('.locale-trigger').click();
    await page.locator('.locale-option').filter({ hasText: 'DE' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');

    await clickStart(page);
    await expectStep(page, 2);
    await expect(page.locator('#appName')).toHaveValue('Persisted App');
  });

  test('restores the next visible step when the saved step is skipped', async ({ page }) => {
    await navigateToStep2(page);
    await fillPersistedStep2(page, 2);
    await clickNext(page);
    await expectStep(page, 3);
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 6);

    await page.evaluate(() => {
      sessionStorage.setItem(
        'appPrivacyPolicyStep',
        JSON.stringify({ savedAt: Date.now(), payload: 5 })
      );
    });

    await page.reload();
    await expectStep(page, 6);
  });

  test('discards saved input after the expiry window', async ({ page }) => {
    await navigateToStep2(page);
    await fillPersistedStep2(page, 3);

    await page.evaluate(() => {
      const expired = Date.now() - 48 * 60 * 60 * 1000;
      for (const key of ['appPrivacyPolicyState', 'appPrivacyPolicyStep']) {
        const raw = sessionStorage.getItem(key);
        if (!raw) continue;
        const envelope = JSON.parse(raw);
        envelope.savedAt = expired;
        sessionStorage.setItem(key, JSON.stringify(envelope));
      }
    });

    await page.reload();
    await expectStep(page, 1);
    await clickStart(page);
    await expect(page.locator('#appName')).toHaveValue('');
  });
});
