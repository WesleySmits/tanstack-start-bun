import { defineConfig } from '@wesley/quality/eslint';
import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.resolve(import.meta.dirname, '../..');
const policy = new Set(['wesley/explained-suppression', '@typescript-eslint/ban-ts-comment']);

const audit = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: [
    ...defineConfig({ tsconfigRootDir: root }),
    { linterOptions: { noInlineConfig: true }, languageOptions: { parserOptions: { projectService: false } } },
  ],
  ruleFilter: ({ ruleId }) => policy.has(ruleId),
});

void test('the audit catches blanket directives that hide their own report from linters', async () => {
  for (const code of [
    '/* oxlint-disable */\nexport const hidden = 1;\n',
    '/* eslint-disable */\nexport const hidden = 1;\n',
  ]) {
    const [result] = await audit.lintText(code, { filePath: path.join(root, 'src/auth/hidden-probe.ts') });
    assert.ok(result);
    assert.ok(
      result.messages.some(({ ruleId }) => ruleId === 'wesley/explained-suppression'),
      code,
    );
  }
});

void test('the repository has no unexplained suppression, including self-hiding ones', async () => {
  const problems = (await audit.lintFiles(['.'])).flatMap(({ filePath, messages }) =>
    messages.flatMap(({ ruleId, line }) =>
      policy.has(ruleId ?? '') ? [`${path.relative(root, filePath)}:${String(line)}`] : [],
    ),
  );
  assert.deepEqual(problems, []);
  // The ESLint CLI applies this file automatically, hiding violations without a comment.
  assert.ok(!existsSync(path.join(root, 'eslint-suppressions.json')));
});
