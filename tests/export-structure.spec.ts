import { test, expect } from '@playwright/test';
import { completeWizard } from './helpers';

test.describe('HTML/Markdown export structure', () => {
  test('HTML export contains complete document structure', async ({ page }) => {
    await completeWizard(page);
    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.modal.is-active')).toBeVisible();

    // Switch to HTML view
    await page.locator('.modal.is-active button.button').filter({ hasText: 'HTML' }).click();
    await page.waitForTimeout(300);

    const html = await page.locator('#privacy_simple_txtarea').inputValue();
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain("<meta charset='utf-8'>");
    expect(html).toContain("<meta name='viewport'");
    expect(html).toContain('<title>');
    expect(html).toContain('<style>');
    expect(html).toContain('<body>');
    expect(html).toContain('\n  <strong>');
    expect(html).toContain('\n  <p>');
    expect(html).toContain('</body>');
    expect(html).toContain('</html>');
  });

  test('Markdown export contains valid markdown formatting', async ({ page }) => {
    await completeWizard(page);
    await page.locator('button.wizard-doc-card').filter({ hasText: 'Privacy Policy' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.modal.is-active')).toBeVisible();

    // Switch to Markdown view
    await page.locator('.modal.is-active button.button').filter({ hasText: 'Markdown' }).click();
    await page.waitForTimeout(300);

    const md = await page.locator('#privacy_simple_txtarea').inputValue();
    // Markdown should contain structured headings, lists, and clean spacing
    expect(md.length).toBeGreaterThan(50);
    expect(md.startsWith('# Privacy Policy\n\n')).toBeTruthy();
    expect(md).toContain('\n\n## Information Collection and Use\n\n');
    expect(md).toContain('\n- ');
    expect(md).not.toMatch(/[ \t]+$/m);
    expect(md).not.toContain('\n\n\n');
  });

  test('T&C HTML export contains complete document structure', async ({ page }) => {
    await completeWizard(page);
    await page.locator('button.wizard-doc-card').filter({ hasText: 'Terms' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.modal.is-active')).toBeVisible();

    // Switch to HTML view
    await page.locator('.modal.is-active button.button').filter({ hasText: 'HTML' }).click();
    await page.waitForTimeout(300);

    const html = await page.locator('#tandc_txtarea').inputValue();
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain("<meta charset='utf-8'>");
    expect(html).toContain('<title>');
    expect(html).toContain('<body>');
  });
});
