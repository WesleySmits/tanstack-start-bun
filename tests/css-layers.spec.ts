import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const order = readFileSync(new URL('../src/styles/layers.css', import.meta.url), 'utf8').trim();

test('the production document establishes layers before linked CSS, including without JavaScript', async ({
  browser,
  request,
}) => {
  const response = await request.get('http://127.0.0.1:3008');
  const html = await response.text();
  expect(response.ok()).toBe(true);
  const prelude = html.indexOf('data-href="css-layer-order"');
  expect(prelude).toBeGreaterThan(0);
  expect(prelude).toBeLessThan(html.indexOf('rel="stylesheet"'));
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:3008');
    await expect.poll(() => page.locator('style[data-href="css-layer-order"]').textContent()).toBe(`${order}\n`);
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await page.locator('html').evaluate((element) => {
      element.dataset.theme = 'light';
    });
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(248, 251, 250)');
  } finally {
    await context.close();
  }
});

test('Storybook fixes precedence before component CSS and late lower layers cannot defeat utilities', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/iframe.html?id=atoms-button--primary&viewMode=story');
  await expect.poll(() => page.locator('style[data-href="css-layer-order"]').textContent()).toBe(`${order}\n`);
  const button = page.locator('#storybook-root button');
  await expect(button).toBeVisible();
  await button.evaluate((element) => {
    element.id = 'layer-probe';
    element.classList.add('hide-on-mobile');
  });
  await page.addStyleTag({
    content: '@layer utilities { @media (width < 48rem) { .hide-on-mobile { display: none; } } }',
  });
  await page.addStyleTag({ content: '@layer app { #layer-probe.hide-on-mobile { display: block; } }' });
  await page.addStyleTag({ content: '@layer components { #layer-probe.hide-on-mobile { display: flex; } }' });
  await expect(button).toHaveCSS('display', 'none');
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(button).toHaveCSS('display', 'block');
  await page.reload();
  await expect.poll(() => page.locator('style[data-href="css-layer-order"]').textContent()).toBe(`${order}\n`);
  await expect(page.getByRole('button')).toBeVisible();
});

test('token documentation reads light overrides from the theme layer', async ({ page }) => {
  await page.goto('/iframe.html?id=foundations-tokens--default&viewMode=story&globals=theme:light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const row = page
    .getByRole('row')
    .filter({ has: page.getByRole('rowheader', { name: '--color-background', exact: true }) });
  await expect(row.getByRole('cell')).toHaveText(['#000', '#f8fbfa']);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(248, 251, 250)');
});

test('feedback pages preserve their own colors and retry state in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const theme of ['dark', 'light']) {
    for (const story of ['failure', 'retrying', 'not-found']) {
      await page.goto(`/iframe.html?id=pages-route-feedback--${story}&viewMode=story&globals=theme:${theme}`);
      await expect(page.locator('main')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
      await expect(page.locator('main')).toHaveCSS('color', 'rgb(255, 255, 255)');
      await expect(page.getByRole('link')).toBeVisible();
      if (story === 'retrying') {
        await expect(page.getByRole('button')).toBeDisabled();
      }
    }
  }
});

test('component keyframes and reduced-motion overrides survive layering', async ({ page }) => {
  await page.goto('/iframe.html?id=atoms-spinner--default&viewMode=story');
  const spinner = page.getByRole('status');
  await expect(spinner).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(spinner).not.toHaveCSS('animation-name', 'none');
  await expect(spinner).toHaveCSS('animation-duration', '0.7s');
});
