import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('contact form validates and announces completion', async ({ page }) => {
  await page.goto('/iframe.html?id=organisms-contactpreferences--default&viewMode=story&a11yScan=playwright');
  const name = page.getByRole('textbox', { name: 'Name' });
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  const errorId = await name.getAttribute('aria-describedby');
  if (!errorId) {
    throw new Error('Invalid name must reference its error message');
  }

  const error = page.locator(`[id="${errorId}"]`);
  await expect(error).toBeVisible();
  await expect(error).not.toBeEmpty();

  await name.fill('Wesley');
  await page.getByRole('textbox', { name: 'Email' }).fill('wesley@example.com');
  await page.getByRole('textbox', { name: 'Message' }).fill('Please reply by email.');
  await page.getByRole('button', { name: 'Save preferences' }).click();
  await expect(page.getByText('Preferences saved for this preview.')).toBeVisible();
});

test('external field error is visible and associated with its control', async ({ page }) => {
  await page.goto('/iframe.html?id=molecules-formfield--external-error&viewMode=story&a11yScan=playwright');
  const email = page.getByRole('textbox', { name: 'Email address' });
  const error = page.getByText('This address is already in use.');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(error).toBeVisible();
  const errorId = await error.getAttribute('id');
  expect(errorId).toBeTruthy();
  expect((await email.getAttribute('aria-describedby'))?.split(' ')).toContain(errorId);
});

test('story is usable at a narrow viewport with no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/iframe.html?id=organisms-contactpreferences--default&viewMode=story&a11yScan=playwright');
  await expect(page.getByRole('heading', { name: 'Contact preferences' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('documentation fits a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/iframe.html?id=molecules-formfield--docs&viewMode=docs&a11yScan=playwright');
  await expect(page.getByRole('heading', { name: 'FormField', exact: true })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('light theme applies to the Storybook document', async ({ page }) => {
  await page.goto(
    '/iframe.html?id=organisms-contactpreferences--default&viewMode=story&globals=theme:light&a11yScan=playwright',
  );
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'light');
});

for (const path of ['story/organisms-contactpreferences--default', 'docs/molecules-formfield--docs']) {
  test(`theme toolbar rethemes ${path}`, async ({ page }) => {
    await page.goto(`/?path=/${path}`);
    const preview = page.frameLocator('#storybook-preview-iframe');
    await expect(preview.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Dark cobalt' }).click();
    await page.getByRole('option', { name: 'Light teal' }).click();
    await expect(preview.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(preview.locator('body')).toHaveAttribute('data-theme', 'light');
  });
}

test('form has no axe violations in its initial state', async ({ page }) => {
  await page.goto('/iframe.html?id=organisms-contactpreferences--default&viewMode=story&a11yScan=playwright');
  await expect(page.getByRole('heading', { name: 'Contact preferences' })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations).toEqual([]);
});
