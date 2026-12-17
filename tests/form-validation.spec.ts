import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, clickNext, expectStep, navigateToStep7, navigateToStep2, fillStep2 } from './helpers';

test.describe('Form Validation', () => {
  test('shows error when app name is empty', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    const appNameInput = page.locator('#appName');
    await appNameInput.fill('');
    await appNameInput.blur();

    await expect(page.locator('#step-2 .help.is-danger').first()).toBeVisible();
  });

  test('shows error when contact info is empty', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    const contactInput = page.locator('#appContact');
    await contactInput.fill('');
    await contactInput.blur();

    await expect(page.locator('#step-2 .help.is-danger').first()).toBeVisible();
  });

  test('shows error for an invalid email address', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('not-an-email');

    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.locator('#appContact')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.card-footer-item').filter({ hasText: 'Next' })).toBeDisabled();
    await expectStep(page, 2);
  });

  test('clears error when field is filled', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    const appNameInput = page.locator('#appName');
    await appNameInput.fill('');
    await appNameInput.blur();
    await expect(page.locator('#step-2 .help.is-danger').first()).toBeVisible();

    await appNameInput.fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await expect(page.getByText('Application Name is required.')).toBeHidden();
    await expect(page.getByText('Email address is required.')).toBeHidden();
    await expect(page.getByText('Enter a valid email address.')).toBeHidden();
  });

  test('step 7 shows error for empty dev name (Individual)', async ({ page }) => {
    await navigateToStep7(page);
    await expectStep(page, 7);

    const devNameInput = page.locator('#devName');
    await devNameInput.fill('');
    await devNameInput.blur();

    await expect(page.locator('#step-7 .help.is-danger').first()).toBeVisible();
  });

  test('step 7 shows error for empty company name (Company)', async ({ page }) => {
    await navigateToStep7(page);
    await expectStep(page, 7);

    await page.locator('input[type="radio"][value="Company"]').check();

    const companyNameInput = page.locator('#companyName');
    await companyNameInput.fill('');
    await companyNameInput.blur();

    await expect(page.locator('#step-7 .help.is-danger').first()).toBeVisible();
  });

  test('GDPR policy shows business address field as required', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await page.locator('input[type="radio"][value="3"]').check();
    const next = page.locator('.card-footer-item').filter({ hasText: 'Next' });
    const businessAddress = page.locator('#businessAddress');
    await expect(next).toBeEnabled();
    await clickNext(page);
    await expectStep(page, 3);
    await expect(businessAddress).toBeVisible();
    await expect(next).toBeDisabled();
    await businessAddress.fill('123 EU Street, Berlin');
    await expect(next).toBeEnabled();
  });

  test('business address is hidden for non-GDPR policies', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await clickNext(page);

    await expect(page.locator('#businessAddress')).not.toBeVisible();
  });

  test('step 3 blocks invalid dates and consent ages', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await clickNext(page);
    await page.locator('#effectiveFromDate').fill('');
    await page.locator('#ageOfDigitalConsent').fill('12');

    const next = page.locator('.card-footer-item').filter({ hasText: 'Next' });
    await expect(next).toBeDisabled();
    await expectStep(page, 3);
    await expect(page.getByText('Choose a valid effective date.')).toBeVisible();
    await expect(page.getByText('Age of digital consent must be a whole number from 13 to 18.')).toBeVisible();
  });

  test('step 3 blocks consent age 19', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
    await clickNext(page);
    await page.locator('#ageOfDigitalConsent').fill('19');

    const next = page.locator('.card-footer-item').filter({ hasText: 'Next' });
    await expect(next).toBeDisabled();
    await expectStep(page, 3);
  });

  test('step 3 accepts consent ages 13 and 18 and rejects decimals', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);
    await clickNext(page);
    await expectStep(page, 3);

    const ageInput = page.locator('#ageOfDigitalConsent');
    const next = page.locator('.card-footer-item').filter({ hasText: 'Next' });

    await ageInput.fill('13');
    await expect(next).toBeEnabled();
    await ageInput.fill('18');
    await expect(next).toBeEnabled();
    await ageInput.fill('13.5');
    await expect(next).toBeDisabled();
    await expect(page.getByText('Age of digital consent must be a whole number from 13 to 18.')).toBeVisible();
  });

  test('step 3 validates calendar dates including leap days', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);
    await clickNext(page);
    await expectStep(page, 3);

    const dateInput = page.locator('#effectiveFromDate');
    const next = page.locator('.card-footer-item').filter({ hasText: 'Next' });

    await dateInput.fill('2025-02-30');
    await expect(next).toBeDisabled();
    await dateInput.fill('2024-02-29');
    await expect(next).toBeEnabled();
  });

  test('whitespace-only values do not satisfy required fields', async ({ page }) => {
    await navigateToStep2(page);
    await fillStep2(page);
    const next = page.locator('.card-footer-item').filter({ hasText: 'Next' });

    await page.locator('#appName').fill('   ');
    await expect(next).toBeDisabled();
    await expect(page.locator('#appName')).toHaveAttribute('aria-invalid', 'true');
  });
});
