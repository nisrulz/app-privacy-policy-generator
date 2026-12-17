import { test, expect, type Page } from '@playwright/test';
import { gotoApp, navigateToStep2, clickStart, clickNext, clickSideStep, expectStep, fillStep2 } from './helpers';

async function fillPersistedStep2(page: Page, policyValue: number) {
  await fillStep2(page, 'Persisted App', 'persist@example.com');
  await page.locator(`input[type="radio"][value="${policyValue}"]`).check();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('appPrivacyPolicyState') || ''))
    .toContain(`"typeOfPolicyInt":${policyValue}`);
}

async function setPersisted(page: Page, key: string, payload: unknown) {
  await page.evaluate(
    ({ key, payload }) => {
      sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), payload }));
    },
    { key, payload }
  );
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

  test('restores policy details after reload', async ({ page }) => {
    await navigateToStep2(page);
    await fillPersistedStep2(page, 3);
    await page.locator('#euRepresentative').fill('EU Rep GmbH');
    await clickNext(page);
    await expectStep(page, 3);

    await page.locator('#businessAddress').fill('123 GDPR Street');
    await page.locator('#effectiveFromDate').fill('2025-06-15');
    await page.locator('#ageOfDigitalConsent').fill('14');
    await page.locator('#pidInfoIn').fill('User email');
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem('appPrivacyPolicyState') || ''))
      .toContain('"ageOfDigitalConsent":14');

    await page.reload();
    await expectStep(page, 3);
    await expect(page.locator('#businessAddress')).toHaveValue('123 GDPR Street');
    await expect(page.locator('#effectiveFromDate')).toHaveValue('2025-06-15');
    await expect(page.locator('#ageOfDigitalConsent')).toHaveValue('14');
    await expect(page.locator('#pidInfoIn')).toHaveValue('User email');

    await clickSideStep(page, 2);
    await expectStep(page, 2);
    await expect(page.locator('#euRepresentative')).toHaveValue('EU Rep GmbH');
  });

  test('restores feature flags, platforms, and enabled services after reload', async ({ page }) => {
    await navigateToStep2(page);
    await fillPersistedStep2(page, 1);
    await clickNext(page);
    await expectStep(page, 3);
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 5);

    await page.locator('label[for="locationcheckbox"]').click();
    await page.locator('label[for="aicheckbox"]').click();
    await page.locator('label[for="datadeletioncheckbox"]').click();
    await clickNext(page);
    await expectStep(page, 6);

    await page.locator('label[for="platform-android"]').click();
    await page.locator('label[for="platform-web"]').click();
    await clickNext(page);
    await expectStep(page, 7);

    await page.locator('#devName').fill('Persisted Dev');
    await clickNext(page);
    await expectStep(page, 8);

    const firstService = page.locator('.scrollable-thirdparty input[type="checkbox"]').first();
    const firstLabel = page.locator('.scrollable-thirdparty label').first();
    await expect(firstLabel).toBeVisible();
    const serviceId = (await firstService.getAttribute('id')) || '';
    const serviceName = serviceId.replace('list-switch-', '');
    await firstLabel.click();

    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem('appPrivacyPolicyState') || ''))
      .toContain(JSON.stringify(serviceName));

    await page.reload();
    await expectStep(page, 8);
    await expect(firstService).toBeChecked();

    await clickSideStep(page, 5);
    await expectStep(page, 5);
    await expect(page.locator('#locationcheckbox')).toBeChecked();
    await expect(page.locator('#aicheckbox')).toBeChecked();
    await expect(page.locator('#datadeletioncheckbox')).toBeChecked();

    await clickSideStep(page, 6);
    await expectStep(page, 6);
    await expect(page.locator('#platform-android')).not.toBeChecked();
    await expect(page.locator('#platform-web')).toBeChecked();
  });

  test('ignores invalid persisted values and keeps defaults', async ({ page }) => {
    await gotoApp(page);
    await setPersisted(page, 'appPrivacyPolicyState', {
      appName: 123,
      appContact: false,
      typeOfPolicyInt: 99,
      ageOfDigitalConsent: 12,
      isLocationTracked: 'yes',
      isAIUsed: 1,
      hasDataDeletion: null,
      platforms: { Android: 'no', iOS: true, Web: 'yes' },
      thirdPartyEnabled: 'Google Analytics',
    });
    await setPersisted(page, 'appPrivacyPolicyStep', 'not-a-step');

    await page.reload();
    await expectStep(page, 1);
    await clickStart(page);
    await expectStep(page, 2);
    await expect(page.locator('#appName')).toHaveValue('');
    await expect(page.locator('#appContact')).toHaveValue('');
    await expect(page.locator('input[type="radio"][value="1"]')).toBeChecked();

    await fillStep2(page, 'Valid App', 'valid@example.com');
    await clickNext(page);
    await expectStep(page, 3);
    await expect(page.locator('#ageOfDigitalConsent')).toHaveValue('16');
    await clickNext(page);
    await expectStep(page, 4);
    await clickNext(page);
    await expectStep(page, 5);
    await expect(page.locator('#locationcheckbox')).not.toBeChecked();
    await expect(page.locator('#aicheckbox')).not.toBeChecked();
    await expect(page.locator('#datadeletioncheckbox')).not.toBeChecked();
    await clickNext(page);
    await expectStep(page, 6);
    await expect(page.locator('#platform-android')).toBeChecked();
    await expect(page.locator('#platform-ios')).toBeChecked();
    await expect(page.locator('#platform-web')).not.toBeChecked();
  });

  test('recovers from malformed saved JSON and starts from step 1', async ({ page }) => {
    await gotoApp(page);
    await page.evaluate(() => {
      sessionStorage.setItem('appPrivacyPolicyState', '{broken json');
      sessionStorage.setItem('appPrivacyPolicyStep', '{broken json');
    });

    await page.reload();
    await expectStep(page, 1);
    await clickStart(page);
    await expectStep(page, 2);
    await expect(page.locator('#appName')).toHaveValue('');
  });

  test('ignores persisted data without a valid timestamp', async ({ page }) => {
    await gotoApp(page);
    await page.evaluate(() => {
      sessionStorage.setItem(
        'appPrivacyPolicyState',
        JSON.stringify({ payload: { appName: 'No Timestamp' } })
      );
      sessionStorage.setItem('appPrivacyPolicyStep', JSON.stringify({ payload: 5 }));
    });

    await page.reload();
    await expectStep(page, 1);
    await clickStart(page);
    await expectStep(page, 2);
    await expect(page.locator('#appName')).toHaveValue('');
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

    await setPersisted(page, 'appPrivacyPolicyStep', 5);

    await page.reload();
    await expectStep(page, 6);
  });

  test('restores the export step from a saved skipped Services step', async ({ page }) => {
    await navigateToStep2(page);
    await fillPersistedStep2(page, 2);
    await setPersisted(page, 'appPrivacyPolicyStep', 8);

    await page.reload();
    await expectStep(page, 9);
  });

  test('restores to step 1 for out-of-range saved steps', async ({ page }) => {
    await gotoApp(page);
    for (const step of [0, 10]) {
      await setPersisted(page, 'appPrivacyPolicyStep', step);
      await page.reload();
      await expectStep(page, 1);
    }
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
