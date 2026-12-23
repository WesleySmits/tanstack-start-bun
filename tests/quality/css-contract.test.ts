import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import stylelint from 'stylelint';

const root = path.resolve(import.meta.dirname, '../..');
const configFile = path.join(root, 'stylelint.config.js');
const component = 'src/components/atoms/Example.module.css';

async function rulesFor(code: string, file = component) {
  const result = await stylelint.lint({ code, codeFilename: path.join(root, file), configFile });

  return result.results.flatMap((entry) => entry.warnings.map(({ rule }) => rule));
}

const rawColors: [string, string][] = [
  ['color-no-hex', '.root { color: #fff; }'],
  ['color-no-hex', '.root { --tone: #000; }'],
  ['color-named', '.root { color: white; }'],
  ['function-disallowed-list', '.root { background: rgb(0 0 0 / 72%); }'],
  ['function-disallowed-list', '.root { background: RGB(0 0 0 / 72%); }'],
  ['function-disallowed-list', '.root { box-shadow: 0 0 0 1px hsl(0 0% 0%); }'],
  ['function-disallowed-list', '.root { box-shadow: 0 0 0 1px HsL(0 0% 0%); }'],
  ['function-disallowed-list', '.root { color: oklch(70% 0.1 200); }'],
  ['function-disallowed-list', '.root { color: OkLcH(70% 0.1 200); }'],
];

void test('components reject raw colors and accept token references', async () => {
  for (const [rule, code] of rawColors) {
    assert.ok((await rulesFor(`@layer components { ${code} }`)).includes(rule), code);
  }

  assert.deepEqual(
    await rulesFor(`@layer components {
      .root { color: var(--color-text); background: color-mix(in srgb, var(--color-action) 20%, transparent); }
      .icon { fill: currentcolor; }
    }`),
    [],
  );
});

void test('raw colors are limited to token, theme and fixed feedback palettes', async () => {
  const approved: [string, string][] = [
    ['@layer tokens { :root { --tone: #000; --shade: rgb(0 0 0 / 45%); } }', 'src/styles/tokens.css'],
    ['@layer theme { [data-theme="light"] { --tone: white; } }', 'src/styles/theme.css'],
    ['@layer app { .page { color: #fff; } }', 'src/components/templates/FeedbackLayout.module.css'],
  ];
  for (const [code, file] of approved) {
    assert.deepEqual(await rulesFor(code, file), [], file);
  }

  const rejected: [string, string][] = [
    ['@layer base { body { color: #fff; } }', 'src/styles/global.css'],
    ['@layer app { .page { color: #fff; } }', 'src/components/templates/OtherLayout.module.css'],
    ['@layer app { .page { color: #fff; } }', 'src/components/pages/Example.module.css'],
    ['@layer app { .docs-props { color: #fff; } }', '.storybook/docs.css'],
  ];
  for (const [code, file] of rejected) {
    assert.ok((await rulesFor(code, file)).includes('color-no-hex'), file);
  }
});

void test('nesting stops at two levels inside the mandatory layer', async () => {
  const allowed = '.root { &[data-open] { @media (width > 40rem) { color: var(--tone); } } }';
  const tooDeep = '.root { &[data-open] { @media (width > 40rem) { &:focus-visible { color: var(--tone); } } } }';
  assert.deepEqual(await rulesFor(`@layer components { ${allowed} }`), []);
  assert.ok((await rulesFor(`@layer components { ${tooDeep} }`)).includes('max-nesting-depth'));
});

void test('selectors stay within the existing specificity and compound ceilings', async () => {
  const allowed = `@layer components {
    @media (hover: hover) { .root:not(:disabled):not([data-disabled]):hover { color: var(--tone); } }
    .control[data-checked] .thumb { color: var(--tone); }
    .root:global(.active) { color: var(--tone); }
  }`;
  assert.deepEqual(await rulesFor(allowed), []);
  const rejected: [string, string][] = [
    ['selector-max-id', '#root { color: var(--tone); }'],
    ['selector-max-specificity', '.root.a.b.c.d { color: var(--tone); }'],
    ['selector-max-compound-selectors', '.a .b .c .d { color: var(--tone); }'],
  ];
  for (const [rule, code] of rejected) {
    assert.ok((await rulesFor(`@layer components { ${code} }`)).includes(rule), code);
  }
});

void test('inline disable comments do not hide violations', async () => {
  const code = `@layer components {
    /* stylelint-disable-next-line color-no-hex -- described exceptions still need config review */
    .root { color: #fff; }
  }`;
  assert.ok((await rulesFor(code)).includes('color-no-hex'));
  assert.ok((await rulesFor(`/* stylelint-disable */\n@layer components { #root { color: var(--tone); } }`)).length);
});
