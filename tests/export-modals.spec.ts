import { test, expect, type Page } from '@playwright/test';
import { completeWizard, completeWizardNoTracking, completeWizardGDPR } from './helpers';

test.use({ serviceWorkers: 'block' });

test.describe('Export and Modals', () => {
  test('format group highlights only the active view', async ({ page }) => {
    await completeWizard(page);
    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();

    const modal = page.locator('.modal.is-active');
    const html = modal.getByRole('button', { name: 'HTML' });
    const markdown = modal.getByRole('button', { name: 'Markdown' });
    const preview = modal.getByRole('button', { name: 'Preview' });

    await expect(preview).toHaveClass(/is-primary/);
    await expect(html).not.toHaveClass(/is-primary/);
    await expect(markdown).not.toHaveClass(/is-primary/);
    await expect(preview).toHaveAttribute('aria-pressed', 'true');
    await expect(html).toHaveAttribute('aria-pressed', 'false');
    await expect(markdown).toHaveAttribute('aria-pressed', 'false');
    await expect(html).toBeVisible();
    await expect(markdown).toBeVisible();
    await expect(preview).toBeVisible();

    const copy = modal.getByRole('button', { name: 'Copy' });
    await expect(copy).toBeVisible();
    await expect(copy).toBeDisabled();

    await html.click();
    await expect(html).toHaveClass(/is-primary/);
    await expect(markdown).not.toHaveClass(/is-primary/);
    await expect(preview).not.toHaveClass(/is-primary/);
    await expect(html).toHaveAttribute('aria-pressed', 'true');
    await expect(markdown).toHaveAttribute('aria-pressed', 'false');
    await expect(preview).toHaveAttribute('aria-pressed', 'false');
    await expect(copy).toBeEnabled();
    await expect(preview).toBeVisible();

    await markdown.click();
    await expect(markdown).toHaveClass(/is-primary/);
    await expect(html).not.toHaveClass(/is-primary/);
    await expect(preview).not.toHaveClass(/is-primary/);
    await expect(markdown).toHaveAttribute('aria-pressed', 'true');
    await expect(html).toHaveAttribute('aria-pressed', 'false');
    await expect(preview).toHaveAttribute('aria-pressed', 'false');

    await preview.click();
    await expect(preview).toHaveClass(/is-primary/);
    await expect(html).not.toHaveClass(/is-primary/);
    await expect(markdown).not.toHaveClass(/is-primary/);
    await expect(preview).toHaveAttribute('aria-pressed', 'true');
    await expect(html).toHaveAttribute('aria-pressed', 'false');
    await expect(markdown).toHaveAttribute('aria-pressed', 'false');
    await expect(copy).toBeVisible();
    await expect(copy).toBeDisabled();
  });

  test.describe('T&C Export', () => {
    test('T&C modal HTML export shows raw HTML', async ({ page }) => {
      await completeWizard(page);

      await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await page.locator('.modal.is-active').getByRole('button', { name: 'HTML' }).click();
      const textarea = page.locator('#tandc_txtarea');
      await expect(textarea).toBeVisible();
      const html = await textarea.inputValue();
      expect(html).toContain('<');
      expect(html.length).toBeGreaterThan(50);
    });

    test('T&C modal Markdown export shows markdown', async ({ page }) => {
      await completeWizard(page);

      await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await page.locator('.modal.is-active').getByRole('button', { name: 'Markdown' }).click();
      const textarea = page.locator('#tandc_txtarea');
      await expect(textarea).toBeVisible();
      const md = await textarea.inputValue();
      expect(md.length).toBeGreaterThan(50);
    });

    test('T&C preview button switches back from HTML/Markdown view', async ({ page }) => {
      await completeWizard(page);

      await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await page.locator('.modal.is-active').getByRole('button', { name: 'HTML' }).click();
      await expect(page.locator('#tandc_txtarea')).toBeVisible();

      await page.locator('.modal.is-active').getByRole('button', { name: 'Preview' }).click();
      await expect(page.locator('#tandc_content')).toBeVisible();
      await expect(page.locator('#tandc_txtarea')).not.toBeVisible();
    });

    test('reports a Markdown converter load failure', async ({ page }) => {
      await page.route('**/js/vendor/turndown.js*', (route) => route.abort());
      await completeWizard(page);

      await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
      const modal = page.locator('.modal.is-active');
      await modal.getByRole('button', { name: 'Markdown' }).click();
      await expect(page.locator('.export-status')).toContainText('Could not prepare the export.');
    });

    test('copies the selected export', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await completeWizard(page);
      await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms & Conditions' }).click();
      const modal = page.locator('.modal.is-active');
      await modal.getByRole('button', { name: 'HTML' }).click();

      const copy = modal.getByRole('button', { name: 'Copy' });
      await expect(copy.locator('svg')).toHaveCount(1);
      await expect(copy).toHaveText('');
      await copy.click();
      await expect(page.locator('.export-status')).toContainText('Copied');
      await expect(modal.locator('.export-status')).toHaveCount(0);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('<!DOCTYPE html>');
      await expect(page.locator('.export-status')).toHaveText('', { timeout: 5000 });
    });
  });

  test.describe('Privacy Policy Export', () => {
    test('Simple policy preview button switches back from HTML view', async ({ page }) => {
      await completeWizard(page);

      await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await page.locator('.modal.is-active').getByRole('button', { name: 'HTML' }).click();
      await expect(page.locator('#privacy_simple_txtarea')).toBeVisible();

      await page.locator('.modal.is-active').getByRole('button', { name: 'Preview' }).click();
      await expect(page.locator('#privacy_simple_content')).toBeVisible();
    });

    test('No Tracking policy has HTML and Markdown export', async ({ page }) => {
      await completeWizardNoTracking(page);

      await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await expect(page.locator('.modal.is-active').getByRole('button', { name: 'HTML' })).toBeVisible();
      await expect(page.locator('.modal.is-active').getByRole('button', { name: 'Markdown' })).toBeVisible();
    });

    test('GDPR policy has HTML and Markdown export', async ({ page }) => {
      await completeWizardGDPR(page);

      await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await expect(page.locator('.modal.is-active').getByRole('button', { name: 'HTML' })).toBeVisible();
      await expect(page.locator('.modal.is-active').getByRole('button', { name: 'Markdown' })).toBeVisible();
    });
  });

  test.describe('Flycricket deploy', () => {
    async function stubFlycricket(page: Page) {
      await page.evaluate(() => {
        (window as any).__flycricketDeploys = [];
        (window as any).fc_deploy = function (contentId: string) {
          (window as any).__flycricketDeploys.push(contentId);
        };
      });
    }

    async function deployFromCard(page: Page, cardName: string) {
      await page.locator('button.wizard-doc-card').filter({ hasText: cardName }).click();
      const modal = page.locator('.modal.is-active');
      await expect(modal).toBeVisible();
      await modal.getByRole('button', { name: 'Deploy to Flycricket' }).click();
    }

    test('Simple policy deploy buttons call the helper with the simple content id', async ({ page }) => {
      await completeWizard(page);
      await stubFlycricket(page);

      await deployFromCard(page, 'Privacy Policy');
      await expect.poll(() => page.evaluate(() => (window as any).__flycricketDeploys)).toEqual(['privacy_simple_content']);

      await page.keyboard.press('Escape');
      await deployFromCard(page, 'Terms & Conditions');
      await expect.poll(() => page.evaluate(() => (window as any).__flycricketDeploys)).toEqual([
        'privacy_simple_content',
        'privacy_simple_content',
      ]);
    });

    test('sends clean paragraph HTML without line-break tags or newlines', async ({ page }) => {
      await completeWizardGDPR(page);
      await page.evaluate(() => {
        (window as any).__fcPayload = null;
        HTMLFormElement.prototype.submit = function () {
          const bodyField = document.getElementById('fc-body') as HTMLInputElement;
          const termsField = document.getElementById('fc-terms') as HTMLInputElement;
          (window as any).__fcPayload = {
            body: bodyField.value,
            terms: termsField.value,
          };
        };
      });

      await deployFromCard(page, 'Privacy Policy');
      const payload = await page.evaluate(() => (window as any).__fcPayload);

      expect(payload).not.toBeNull();
      expect(payload.body).toContain('<p><strong>');
      expect(payload.body).toContain('<ul><li>');
      expect(payload.body).toContain('<a href="https://ico.org.uk"');
      expect(payload.body).not.toContain('<br');
      expect(payload.body).not.toContain('<p></p>');
      expect(payload.body).not.toMatch(/[\r\n]/);
      expect(payload.terms).toContain('<p>These terms and conditions apply to the');
      expect(payload.terms).not.toContain('<br');
      expect(payload.terms).not.toMatch(/[\r\n]/);
    });

    test('No Tracking policy deploy button calls the helper with the no-tracking content id', async ({ page }) => {
      await completeWizardNoTracking(page);
      await stubFlycricket(page);

      await deployFromCard(page, 'Privacy Policy');
      await expect.poll(() => page.evaluate(() => (window as any).__flycricketDeploys)).toEqual(['privacy_notrack_content']);
    });

    test('GDPR policy and Terms deploy buttons call the helper with the GDPR content id', async ({ page }) => {
      await completeWizardGDPR(page);
      await stubFlycricket(page);

      await deployFromCard(page, 'Privacy Policy');
      await expect.poll(() => page.evaluate(() => (window as any).__flycricketDeploys)).toEqual(['privacy_gdpr_content']);

      await page.keyboard.press('Escape');
      await deployFromCard(page, 'Terms & Conditions');
      await expect.poll(() => page.evaluate(() => (window as any).__flycricketDeploys)).toEqual([
        'privacy_gdpr_content',
        'privacy_gdpr_content',
      ]);
    });
  });

  test.describe('FAQ and Disclaimer Modals', () => {
    test('can open and close FAQ modal from step 1', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.locator('button.has-info').first().click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await page.locator('.modal.is-active button.delete').click();
      await expect(page.locator('.modal.is-active')).not.toBeVisible();
    });

    test('can open and close Disclaimer modal from step 1', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const disclaimerButton = page.locator('#step-1 button.link-button').filter({ hasText: /Disclaimer|Haftungsausschluss/ }).first();
      await disclaimerButton.click();
      await expect(page.locator('.modal.is-active')).toBeVisible();

      await page.locator('.modal.is-active button.delete').click();
      await expect(page.locator('.modal.is-active')).not.toBeVisible();
    });

    test('FAQ modal uses the close icon only', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.locator('button.has-info').first().click();
      const dialog = page.locator('.modal.is-active');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('.modal-card-foot')).toHaveCount(0);

      await dialog.locator('button.delete').click();
      await expect(dialog).not.toBeVisible();
    });

    test('dialog traps focus, closes with Escape, and restores focus', async ({ page }) => {
      await page.goto('/');
      const opener = page.locator('button.has-info').first();
      await opener.click();
      const dialog = page.getByRole('dialog', { name: /Frequently Asked Questions/ });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('button.delete')).toBeFocused();

      await page.keyboard.press('Shift+Tab');
      await expect(dialog.getByRole('button', { name: 'close' }).last()).toBeFocused();
      await page.keyboard.press('Escape');

      await expect(dialog).not.toBeVisible();
      await expect(opener).toBeFocused();
    });
  });
});
