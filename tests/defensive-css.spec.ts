import { expect, test } from '@playwright/test';

const buttonUrl = 'http://127.0.0.1:6007/iframe.html?id=atoms-button--primary&viewMode=story';

test('hover feedback is available to a mouse without sticking after touch activation', async ({ page, browser }) => {
  await page.goto(buttonUrl);
  const button = page.getByRole('button', { name: 'Save changes' });
  await expect(button).toHaveCSS('filter', 'none');
  await button.hover();
  await expect(button).toHaveCSS('filter', 'brightness(1.1)');

  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  try {
    const touchPage = await context.newPage();
    await touchPage.goto(buttonUrl);
    expect(await touchPage.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
    const touchButton = touchPage.getByRole('button', { name: 'Save changes' });
    await touchButton.tap();
    await expect(touchButton).toHaveCSS('filter', 'none');
  } finally {
    await context.close();
  }
});

test('switch thumb movement respects motion preference without changing its state behavior', async ({ page }) => {
  await page.goto('/iframe.html?id=atoms-switch--off&viewMode=story');
  const control = page.getByRole('switch');
  const thumb = control.locator('span');
  await expect(thumb).toHaveCSS('transition-duration', '0s');
  await control.focus();
  await page.keyboard.press('Space');
  await expect(control).toBeChecked();
  await expect(thumb).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 16, 0)');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(thumb).toHaveCSS('transition-property', 'transform');
  await expect(thumb).toHaveCSS('transition-duration', '0.14s');
  await page.keyboard.press('Space');
  await expect(control).not.toBeChecked();
  await expect(thumb).toHaveCSS('transform', 'none');
});

test('horizontal tab scrolling retains a single row and vertical page scroll chaining', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/iframe.html?id=molecules-tabs--default&viewMode=story');
  const list = page.getByRole('tablist');
  await expect(list).toHaveCSS('flex-wrap', 'nowrap');
  await expect(list).toHaveCSS('overscroll-behavior-x', 'contain');
  await expect(list).toHaveCSS('overscroll-behavior-y', 'auto');
  await expect(list).toHaveCSS('scrollbar-gutter', 'auto');
});
