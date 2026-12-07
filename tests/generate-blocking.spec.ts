import { test, expect } from '@playwright/test';
import { completeWizard, completeWizardGDPR } from './helpers';

test.describe('Generate Blocking', () => {
  test('modal does not open when required fields are cleared', async ({ page }) => {
    await completeWizard(page);

    await page.evaluate(() => {
      const app = (document.getElementById('app') as any).__vue_app__;
      const proxy = app._container._vnode.component.proxy;
      proxy.appName = '';
      proxy.appContact = '';
    });
    await page.waitForTimeout(200);

    await page.locator('.card-footer-item').filter({ hasText: 'Privacy Policy' }).click({ force: true });
    await page.waitForTimeout(500);
    await expect(page.locator('.modal.is-active')).not.toBeVisible();
  });

  test('T&C modal does not open when required fields are cleared', async ({ page }) => {
    await completeWizard(page);

    await page.evaluate(() => {
      const app = (document.getElementById('app') as any).__vue_app__;
      const proxy = app._container._vnode.component.proxy;
      proxy.appName = '';
      proxy.appContact = '';
    });
    await page.waitForTimeout(200);

    await page.locator('.card-footer-item').filter({ hasText: 'Terms & Conditions' }).click({ force: true });
    await page.waitForTimeout(500);
    await expect(page.locator('.modal.is-active')).not.toBeVisible();
  });

  test('modal opens when all required fields are filled', async ({ page }) => {
    await completeWizard(page);

    await page.locator('.card-footer-item').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();
  });

  test('final generation revalidates GDPR, date, age, and platform fields', async ({ page }) => {
    await completeWizardGDPR(page);
    await page.evaluate(() => {
      const app = (document.getElementById('app') as any).__vue_app__;
      const proxy = app._container._vnode.component.proxy;
      proxy.businessAddress = '';
      proxy.effectiveFromDate = '';
      proxy.ageOfDigitalConsent = 12;
      Object.keys(proxy.platforms).forEach((platform) => { proxy.platforms[platform] = false; });
    });

    await page.locator('.card-footer-item').filter({ hasText: 'Privacy Policy' }).click({ force: true });
    await expect(page.locator('.modal.is-active')).not.toBeVisible();
  });
});
