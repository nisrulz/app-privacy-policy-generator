import { test, expect } from '@playwright/test';
import { gotoApp, clickStart, clickNext, expectStep, completeWizard, completeWizardGDPR } from './helpers';

test.describe('Policy Output', () => {
  test('generates and displays Simple privacy policy', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    const content = page.locator('#privacy_simple_content');
    await expect(content).toBeVisible();
    const text = await content.textContent();
    expect(text).toContain('Test App');
    expect(text).toContain('test@example.com');
  });

  test('generates and displays Terms & Conditions', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    const content = page.locator('#tandc_content');
    await expect(content).toBeVisible();
    const text = await content.textContent();
    expect(text).toContain('Test App');
  });

  test('can switch to HTML view in privacy policy modal', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    await page.locator('.modal.is-active').getByRole('button', { name: 'HTML' }).click();
    const textarea = page.locator('#privacy_simple_txtarea');
    await expect(textarea).toBeVisible();
    const html = await textarea.inputValue();
    expect(html).toContain('<');
  });

  test('can switch to Markdown view in privacy policy modal', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    await page.locator('.modal.is-active').getByRole('button', { name: 'Markdown' }).click();
    const textarea = page.locator('#privacy_simple_txtarea');
    await expect(textarea).toBeVisible();
    const md = await textarea.inputValue();
    expect(md.length).toBeGreaterThan(0);
  });

  test('can close modal with close button', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    await page.locator('.modal.is-active button[aria-label="close"]').click();
    await expect(page.locator('.modal.is-active')).not.toBeVisible();
  });

  test('GDPR policy includes business address', async ({ page }) => {
    await gotoApp(page);
    await clickStart(page);
    await expectStep(page, 2);

    await page.locator('#appName').fill('Test App');
    await page.locator('#appContact').fill('test@example.com');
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

    await page.locator('#devName').fill('Test Dev');
    await clickNext(page);
    await expectStep(page, 8);

    await clickNext(page);
    await expectStep(page, 9);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    const content = await page.locator('#privacy_gdpr_content').textContent();
    expect(content).toContain('123 Test Street, Berlin, Germany');
  });

  test('GDPR authority links have a space before the link text', async ({ page }) => {
    await completeWizardGDPR(page);
    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();

    const content = page.locator('#privacy_gdpr_content');
    await expect(content).toContainText('can be found at: https://edpb.ec.europa.eu/about-edpb/members_en');
    await expect(content).toContainText("Commissioner's Office at https://ico.org.uk");
    expect(await content.textContent()).not.toContain('athhttps');
  });

  test('renders policy paragraphs without stray markup characters', async ({ page }) => {
    await completeWizard(page);
    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    const content = page.locator('#privacy_simple_content');
    await expect(content).toBeVisible();
    await expect(content).not.toContainText('>');
  });

  test('policy includes the generator attribution text', async ({ page }) => {
    await completeWizard(page);
    await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
    const content = page.locator('#tandc_content');
    await expect(content).toContainText('This Terms & Conditions page was generated by');
  });

  test('policy includes app name and developer name', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    const text = await page.locator('#privacy_simple_content').textContent();
    expect(text).toContain('Test App');
    expect(text).toContain('John Doe');
  });

  test('T&C modal has HTML and Markdown export buttons', async ({ page }) => {
    await completeWizard(page);

    await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
    await expect(page.locator('.modal.is-active')).toBeVisible();

    await expect(page.locator('.modal.is-active').getByRole('button', { name: 'HTML' })).toBeVisible();
    await expect(page.locator('.modal.is-active').getByRole('button', { name: 'Markdown' })).toBeVisible();
  });
});
