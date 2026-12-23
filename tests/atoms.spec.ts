import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const storybookUrl = process.env.STORYBOOK_URL ?? 'http://127.0.0.1:6007';

async function openStory(page: Page, id: string, theme = 'dark') {
  await page.goto(`${storybookUrl}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}&a11yScan=playwright`);
  await expect(page.locator('#storybook-root > *').first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

test('disabled and loading buttons cannot be activated', async ({ page }) => {
  for (const id of ['atoms-button--disabled', 'atoms-button--loading']) {
    await openStory(page, id);
    const button = page.getByRole('button');
    await expect(button).toBeDisabled();
    await expect(button.click({ timeout: 400 })).rejects.toThrow();
    if (id === 'atoms-button--loading') {
      await expect(button).toHaveAttribute('aria-busy', 'true');
    }
  }
});

test('checkbox and switch toggle with Space', async ({ page }) => {
  for (const [id, role] of [
    ['atoms-checkbox--unchecked', 'checkbox'],
    ['atoms-switch--off', 'switch'],
  ] as const) {
    await openStory(page, id);
    const control = page.getByRole(role);
    await control.focus();
    await page.keyboard.press('Space');
    await expect(control).toBeChecked();
    await page.keyboard.press('Space');
    await expect(control).not.toBeChecked();
  }
});

test('radio arrows change the selected value', async ({ page }) => {
  await openStory(page, 'atoms-radiogroup--default');
  const monthly = page.getByRole('radio', { name: 'Monthly' });
  const yearly = page.getByRole('radio', { name: 'Yearly' });
  await expect(monthly).toBeChecked();
  await monthly.focus();
  await page.keyboard.press('ArrowDown');
  await expect(yearly).toBeChecked();
  await expect(monthly).not.toBeChecked();
});

test('links retain native destination semantics', async ({ page }) => {
  await openStory(page, 'atoms-link--default');
  await expect(page.getByRole('link', { name: 'Read the details' })).toHaveAttribute('href', '#details');
});

test('textarea inherits Field.Root name and disabled state and validates changes', async ({ page }) => {
  await openStory(page, 'atoms-textarea--field-contract');
  const locked = page.getByRole('textbox', { name: 'Locked notes' });
  const required = page.getByRole('textbox', { name: 'Required notes' });

  await expect(locked).toBeDisabled();
  await expect(locked).toHaveAttribute('name', 'locked-notes');
  await expect(required).toHaveAttribute('name', 'required-notes');
  await expect(required).toHaveAttribute('rows', '4');

  await required.focus();
  await required.press('Tab');
  await expect(page.getByText('Please add notes')).toBeHidden();
  await required.fill('Draft');
  await required.clear();
  await required.press('Tab');
  await expect(page.getByText('Please add notes')).toBeVisible();
  await required.fill('A clear project description');
  await required.press('Tab');
  await expect(page.getByText('Please add notes')).toBeHidden();
});

const accessibleStories = [
  'atoms-button--primary',
  'atoms-input--empty',
  'atoms-checkbox--unchecked',
  'atoms-switch--off',
  'atoms-radiogroup--default',
  'atoms-textarea--empty',
];

for (const theme of ['dark', 'light'] as const) {
  for (const id of accessibleStories) {
    test(`${id} has no WCAG A or AA violations in ${theme}`, async ({ page }) => {
      await openStory(page, id, theme);
      const results = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}
