import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import stylelint from 'stylelint';

const root = path.resolve(import.meta.dirname, '../..');
const configFile = path.join(root, 'stylelint.config.js');

async function rulesFor(code: string, file = 'src/components/atoms/Example.module.css') {
  const result = await stylelint.lint({ code, codeFilename: path.join(root, file), configFile });

  return result.results.flatMap((entry) => entry.warnings.map(({ rule }) => rule));
}

const cases = [
  {
    rule: 'no-accidental-hover',
    invalid: '.root:hover { color: var(--tone); } .root:focus-visible { outline: 2px solid var(--tone); }',
    valid:
      '@media (hover: hover) { .root:hover { color: var(--tone); } } .root:focus-visible { outline: 2px solid var(--tone); }',
  },
  {
    rule: 'no-mixed-vendor-prefixes',
    invalid: '.root::-webkit-input-placeholder, .root::-moz-placeholder { color: var(--tone); }',
    valid: '.root::-webkit-input-placeholder { color: var(--tone); } .root::-moz-placeholder { color: var(--tone); }',
  },
  {
    rule: 'require-background-repeat',
    invalid: '.root { background-image: url("example.svg"); }',
    valid: '.root { background-image: url("example.svg"); background-repeat: no-repeat; }',
  },
  {
    rule: 'require-flex-wrap',
    invalid: '.root { display: flex; }',
    valid: '.root { display: flex; flex-wrap: nowrap; }',
  },
  {
    rule: 'require-overscroll-behavior',
    invalid: '.root { overflow-y: auto; scrollbar-gutter: stable; }',
    valid: '.root { overflow-y: auto; overscroll-behavior-y: contain; scrollbar-gutter: stable; }',
  },
  {
    rule: 'require-scrollbar-gutter',
    invalid: '.root { overflow-x: auto; overscroll-behavior-x: contain; }',
    valid: '.root { overflow-x: auto; overscroll-behavior-x: contain; scrollbar-gutter: auto; }',
  },
  {
    rule: 'require-prefers-reduced-motion',
    invalid: '.root { animation: spin 1s linear infinite; }',
    valid: '@media (prefers-reduced-motion: no-preference) { .root { animation: spin 1s linear infinite; } }',
  },
];

for (const { rule, invalid, valid } of cases) {
  void test(`the consumer configuration enforces defensive-css/${rule}`, async () => {
    assert.ok((await rulesFor(`@layer components { ${invalid} }`)).includes(`defensive-css/${rule}`));
    assert.deepEqual(await rulesFor(`@layer components { ${valid} }`), []);
  });
}

void test('pure-selector checks stay active for components while global base/theme selectors are intentional', async () => {
  assert.ok(
    (await rulesFor('@layer components { button { color: var(--tone); } }')).includes(
      'defensive-css/require-pure-selectors',
    ),
  );
  assert.ok(
    (await rulesFor('@layer components { [data-theme="light"] { color: var(--tone); } }')).includes(
      'defensive-css/require-pure-selectors',
    ),
  );
  assert.deepEqual(await rulesFor('@layer base { body { color: var(--tone); } }', 'src/styles/global.css'), []);
  assert.deepEqual(
    await rulesFor('@layer theme { [data-theme="light"] { --tone: red; } }', 'src/styles/theme.css'),
    [],
  );
});
