import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

test.use({ baseURL: 'http://127.0.0.1:6007' });

async function openStory(page: Page, id: string, theme = 'dark') {
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}&a11yScan=playwright`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('body')).toHaveAttribute('data-theme', theme);
}

test('dialog traps focus, closes with Escape, and restores trigger focus', async ({ page }) => {
  await openStory(page, 'molecules-dialog--default');
  const trigger = page.getByRole('button', { name: 'Open dialog' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Project settings' })).toBeVisible();
  for (let index = 0; index < 3; index += 1) {
    await page.keyboard.press('Tab');
    await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('long dialog content remains scrollable on a short viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await openStory(page, 'molecules-dialog--long-content');
  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await expect(dialog).toHaveCSS('overscroll-behavior-y', 'contain');
  await expect(dialog).toHaveCSS('scrollbar-gutter', 'stable');
  await dialog.getByRole('button', { name: 'Save settings' }).scrollIntoViewIfNeeded();
  await expect(dialog.getByRole('button', { name: 'Save settings' })).toBeVisible();
});

test('menu keyboard navigation cannot activate disabled actions', async ({ page }) => {
  await openStory(page, 'molecules-menu--default');
  const trigger = page.getByRole('button', { name: 'Project actions' });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  // Opening by keyboard focuses the first item; a key pressed before focus moves in would reach the trigger.
  await expect(page.getByRole('menuitem', { name: 'Duplicate project' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Archive project' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Delete project' })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');
  await expect(menu).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Archive project' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
});

test('select displays option labels and updates the chosen value', async ({ page }) => {
  await openStory(page, 'molecules-select--default');
  const trigger = page.getByRole('combobox', { name: 'Project role' });
  await expect(trigger.locator('option', { hasText: 'Owner' })).toBeDisabled();
  await trigger.selectOption('editor');
  await expect(trigger).toHaveValue('editor');
});

test('native select stays usable inside a modal dialog', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await openStory(page, 'molecules-select--in-dialog');
  await page.getByRole('button', { name: 'Edit access' }).click();
  const dialog = page.getByRole('dialog');
  const select = dialog.getByRole('combobox', { name: 'Project role' });
  await expect(select).toBeVisible();
  await select.focus();
  await page.keyboard.press('v');
  await expect(select).toHaveValue('viewer');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Continue' })).toBeFocused();
  await expect(dialog).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
});

test('tabs follow arrow keys and exclude disabled tabs', async ({ page }) => {
  await openStory(page, 'molecules-tabs--default');
  await page.getByRole('tab', { name: 'Overview' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Members' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Members' })).toContainText('People with access');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Billing' })).not.toHaveAttribute('aria-selected', 'true');
});

test('tooltip opens from keyboard focus', async ({ page }) => {
  await openStory(page, 'molecules-tooltip--default');
  const trigger = page.getByRole('button', { name: 'Information about sharing' });
  await trigger.focus();
  await expect(page.getByRole('tooltip')).toContainText('Anyone with this link');
  await expect(trigger).toHaveAccessibleDescription('Anyone with this link can view the project.');
});

for (const theme of ['dark', 'light']) {
  test(`${theme} dialog and native select meet automated accessibility checks`, async ({ page }) => {
    await openStory(page, 'molecules-dialog--default', theme);
    await page.getByRole('button', { name: 'Open dialog' }).click();
    const dialogResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(dialogResults.violations).toEqual([]);

    await openStory(page, 'molecules-select--default', theme);
    await page.getByRole('combobox', { name: 'Project role' }).focus();
    const selectResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(selectResults.violations).toEqual([]);
  });
}
