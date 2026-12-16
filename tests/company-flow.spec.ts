import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, clickNext, expectStep, fillStep2, navigateToStep7, completeWizardCompany } from './helpers';

test.describe('Company Developer Flow', () => {
  test('step 7 shows company name field when Company is selected', async ({ page }) => {
    await navigateToStep7(page);
    await expectStep(page, 7);

    await page.locator('input[type="radio"][value="Company"]').check();

    await expect(page.locator('#companyName')).toBeVisible();
    await expect(page.locator('#devName')).not.toBeVisible();
  });

  test('step 7 shows dev name field when Individual is selected', async ({ page }) => {
    await navigateToStep7(page);
    await expectStep(page, 7);

    await page.locator('input[type="radio"][value="Individual"]').check();

    await expect(page.locator('#devName')).toBeVisible();
    await expect(page.locator('#companyName')).not.toBeVisible();
  });

  test('step 7 blocks advancement without company name when Company selected', async ({ page }) => {
    await navigateToStep7(page);
    await expectStep(page, 7);

    await page.locator('input[type="radio"][value="Company"]').check();

    const nextBtn = page.locator('button.card-footer-item').filter({ hasText: 'Next' });
    await expect(nextBtn).toBeDisabled();

    await page.locator('#companyName').fill('Acme Corp');
    await expect(nextBtn).toBeEnabled();
  });

  test('company name appears in generated privacy policy', async ({ page }) => {
    await completeWizardCompany(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    const content = await page.locator('#privacy_simple_content').textContent();
    expect(content).toContain('Acme Corp');
    expect(content).not.toContain('[Developer/Company name]');
  });

  test('company name appears in Terms & Conditions', async ({ page }) => {
    await completeWizardCompany(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    const content = await page.locator('#tandc_content').textContent();
    expect(content).toContain('Acme Corp');
  });
});
