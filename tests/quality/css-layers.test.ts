import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import stylelint from 'stylelint';

const root = path.resolve(import.meta.dirname, '../..');
const configFile = path.join(root, 'stylelint.config.js');
const order = '@layer reset, tokens, theme, base, components, app, utilities;';

async function warnings(code: string, file = 'src/components/atoms/Example.module.css') {
  const result = await stylelint.lint({ code, codeFilename: path.join(root, file), configFile });

  return result.results.flatMap((entry) => entry.warnings);
}

void test('the canonical file fixes the agreed order, and other files cannot declare it', async () => {
  assert.equal(readFileSync(path.join(root, 'src/styles/layers.css'), 'utf8').trim(), order);
  assert.deepEqual(await warnings(order, 'src/styles/layers.css'), []);
  assert.ok((await warnings(order)).some(({ rule }) => rule === 'wesley/css-layers'));
  assert.ok((await warnings('@layer components, base;', 'src/styles/layers.css')).length);
  assert.ok((await warnings(`${order}\n@layer app { .root { color: var(--tone); } }`, 'src/styles/layers.css')).length);
});

void test('component layers accept states, conditions, local syntax and keyframes', async () => {
  const code = `@layer components {
    .root:global(.active) { color: var(--tone); }
    @media (prefers-reduced-motion: reduce) { .root { animation: none; } }
    @supports (display: grid) { .root { display: grid; } }
    @keyframes spin { to { transform: rotate(360deg); } }
  }`;
  assert.deepEqual(await warnings(code), []);
});

void test('layer and import escape hatches fail the real consumer configuration', async () => {
  const rejected = [
    '.root { color: var(--tone); }',
    '@layer components { .root { color: var(--tone); } } .escape { color: var(--tone); }',
    '@media (width < 40rem) { .root { color: var(--tone); } }',
    '@layer { .root { color: var(--tone); } }',
    '@layer surprise { .root { color: var(--tone); } }',
    '@layer components { @layer app { .root { color: var(--tone); } } }',
    '@media (width < 40rem) { @layer components { .root { color: var(--tone); } } }',
    '@layer utilities { .root { color: var(--tone); } }',
    '@import "external.css";',
    '@import "external.css" layer(components);',
    '@import "external.css" layer;',
    '@font-face { font-family: Example; src: url("example.woff2"); }',
    '@property --tone { syntax: "<color>"; inherits: true; initial-value: transparent; }',
    '@keyframes spin { to { transform: rotate(360deg); } }',
    '@layer components { .root { color: var(--tone) !important; } }',
  ];
  for (const code of rejected) {
    assert.ok((await warnings(code)).length, code);
  }
});

void test('theme, composition and utility ownership stays explicit', async () => {
  assert.deepEqual(await warnings('@layer theme { :root { --tone: red; } }', 'src/styles/theme.css'), []);
  assert.deepEqual(
    await warnings('@layer app { .root { color: var(--tone); } }', 'src/components/pages/Example.module.css'),
    [],
  );
  assert.deepEqual(await warnings('@layer utilities { .hidden { display: none; } }', 'src/styles/utilities.css'), []);
  assert.ok((await warnings('@layer app { .root { color: var(--tone); } }')).length);
  assert.ok((await warnings('@layer theme { :root { --tone: red; } }', 'src/styles/tokens.css')).length);
  assert.ok((await warnings('@layer components { .root { color: var(--tone); } }', 'src/styles/rogue.css')).length);
});

void test('only global entry imports and the existing Storybook padding exception are accepted', async () => {
  assert.deepEqual(await warnings('@import "./tokens.css";\n@import "./theme.css";', 'src/styles/global.css'), []);
  assert.ok((await warnings('@import "./other.css";', 'src/styles/global.css')).length);
  assert.deepEqual(
    await warnings(
      '@layer app { @media (width < 40rem) { .sbdocs-wrapper { padding: 24px 16px !important; } } }',
      '.storybook/docs.css',
    ),
    [],
  );
  assert.ok((await warnings('@layer app { .root { padding: 0 !important; } }', '.storybook/docs.css')).length);
});
