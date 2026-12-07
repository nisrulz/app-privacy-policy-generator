import { test, expect } from '@playwright/test';
import { completeWizard } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('export actions fit inside the dialog on a narrow screen', async ({ page }) => {
  await completeWizard(page);
  await page.locator('button.card-footer-item').filter({ hasText: 'Privacy Policy' }).click();

  const modal = page.locator('#modal-privacy-simple');
  const footer = modal.locator('.modal-card-foot');
  await expect(footer).toBeVisible();

  const copy = footer.getByRole('button', { name: 'Copy' });
  await expect(copy).toBeVisible();
  await expect(copy).toBeDisabled();

  await page.getByRole('button', { name: 'Markdown' }).click();
  await expect(copy).toBeEnabled();

  await expect(footer.getByRole('button', { name: 'Download' })).toHaveCount(0);
  await expect(copy.locator('svg')).toHaveCount(1);

  const overflow = await footer.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  const cardBox = await modal.locator('.modal-card').boundingBox();
  const buttonBoxes = await footer.locator('button').evaluateAll((buttons) =>
    buttons.map((button) => {
      const rect = button.getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    })
  );
  expect(buttonBoxes.length).toBeGreaterThan(0);
  for (const box of buttonBoxes) {
    expect(box.left).toBeGreaterThanOrEqual(cardBox!.x - 1);
    expect(box.right).toBeLessThanOrEqual(cardBox!.x + cardBox!.width + 1);
  }

  for (const group of ['.export-actions', '.secondary-actions']) {
    const groupBoxes = await footer.locator(`${group} .button`).evaluateAll((buttons) =>
      buttons
        .filter((button) => (button as HTMLElement).offsetParent !== null)
        .map((button) => {
          const rect = button.getBoundingClientRect();
          return { left: rect.left, right: rect.right };
        })
    );
    for (let i = 1; i < groupBoxes.length; i++) {
      expect(Math.abs(groupBoxes[i].left - groupBoxes[i - 1].right)).toBeLessThanOrEqual(2);
    }
  }
});
