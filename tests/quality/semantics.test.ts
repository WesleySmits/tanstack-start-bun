import { defineConfig } from '@wesley/quality/eslint';
import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';

// The project service parses only files on disk, so these paths name existing
// application and presentation modules while linting replacement text.
const application = 'src/routing/RouteError.tsx';
const presentation = 'src/components/pages/NotFoundPage.tsx';
const root = path.resolve(import.meta.dirname, '../..');
const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: defineConfig({ tsconfigRootDir: root }) });
const semantic = [
  '@eslint-react/dom-no-missing-button-type',
  'jsx-a11y/anchor-ambiguous-text',
  'jsx-a11y/anchor-has-content',
  'jsx-a11y/anchor-is-valid',
  'jsx-a11y/control-has-associated-label',
  'wesley/internal-anchor',
];

async function lint(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath });
  assert.ok(result);

  return result.messages.map(({ fatal, message, ruleId }) => {
    assert.notEqual(fatal, true, message);

    return ruleId;
  });
}

async function rulesFor(jsx: string, filePath = application) {
  const code = `import { Link } from '@tanstack/react-router';\nexport function View({ kind, label, open, url }: { kind: 'button' | 'submit'; label: string; open: () => void; url: string }) { return ${jsx}; }`;

  return (await lint(code, filePath)).filter((ruleId) => semantic.includes(ruleId ?? ''));
}

void test('accepts typed router links, non-route anchors and named native buttons', async () => {
  for (const jsx of [
    '<Link to="/">Home page</Link>',
    '<Link to="/" hash="pricing">Pricing</Link>',
    '<a href="https://tanstack.com">TanStack docs</a>',
    '<a href="#main">Skip to content</a>',
    '<a href="/files/report.pdf">Annual report</a>',
    '<a href="/export" download>Export orders</a>',
    '<a href={url}>{label}</a>',
    '<button type="button" onClick={open}>Open</button>',
    '<button type={kind}>{label}</button>',
    '<button type="button" aria-label={label} onClick={open}><svg aria-hidden="true" /></button>',
  ]) {
    assert.deepEqual(await rulesFor(jsx), [], jsx);
  }
});

void test('requires an explicit button type', async () => {
  assert.deepEqual(await rulesFor('<button onClick={open}>Open</button>'), [
    '@eslint-react/dom-no-missing-button-type',
  ]);
});

void test('requires accessible names on controls and links, including Link', async () => {
  assert.ok(
    (await rulesFor('<button type="button" onClick={open}><svg aria-hidden="true" /></button>')).includes(
      'jsx-a11y/control-has-associated-label',
    ),
  );
  assert.ok((await rulesFor('<Link to="/" />')).includes('jsx-a11y/anchor-has-content'));
  assert.ok((await rulesFor('<Link to="/">Click here</Link>')).includes('jsx-a11y/anchor-ambiguous-text'));
});

void test('rejects anchors and Links used as buttons', async () => {
  for (const jsx of [
    '<a onClick={open}>Open</a>',
    '<a href="#" onClick={open}>Open</a>',
    '<Link onClick={open}>Open</Link>',
  ]) {
    assert.ok((await rulesFor(jsx)).includes('jsx-a11y/anchor-is-valid'), jsx);
  }
});

void test('rejects literal internal anchors in application code but not in presentation layers', async () => {
  const jsx = '<a href="/">Home page</a>';
  assert.deepEqual(await rulesFor(jsx), ['wesley/internal-anchor']);
  assert.deepEqual(await rulesFor(jsx, presentation), []);
});

void test('semantic rules compose with class and production import restrictions', async () => {
  const code =
    'import { user } from "./users.fixtures"; export class View { private name = user; render() { return <a href="/">{this.name}</a>; } }';
  const rules = await lint(code, application);
  for (const ruleId of ['no-restricted-syntax', 'no-restricted-imports', 'wesley/internal-anchor']) {
    assert.ok(rules.includes(ruleId), ruleId);
  }
});
