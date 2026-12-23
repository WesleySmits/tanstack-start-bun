import { defineConfig } from '@wesley/quality/eslint';
import styleConfig from '@wesley/quality/stylelint';
import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import stylelint from 'stylelint';

const root = path.resolve(import.meta.dirname, '../..');
const base = defineConfig({ tsconfigRootDir: root });
const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: base });

void test('production imports reject fixtures and tests while stories can use fixtures', async () => {
  const code = 'import { user } from "./users.fixtures"; export const selected = user;';
  const [production] = await eslint.lintText(code, { filePath: 'src/auth/redirect.ts' });
  assert.ok(production);
  const [story] = await eslint.lintText(code, { filePath: 'src/components/pages/TemplateWelcome.stories.tsx' });
  assert.ok(story);
  assert.ok(production.messages.some(({ ruleId }) => ruleId === 'no-restricted-imports'));
  assert.ok(!story.messages.some(({ ruleId }) => ruleId === 'no-restricted-imports'));
});

void test('curly remains enabled after Prettier compatibility config', async () => {
  const [result] = await eslint.lintText('export function run(value: boolean): void { if (value) return; }', {
    filePath: 'src/auth/redirect.ts',
  });
  assert.ok(result);
  assert.ok(result.messages.some(({ ruleId }) => ruleId === 'curly'));
});

void test('typed lint rejects assertions that bypass narrowing', async () => {
  const [result] = await eslint.lintText(
    'export function readName(input: unknown): string { const user = input as { name: string }; return user.name; }',
    { filePath: 'src/auth/redirect.ts' },
  );
  assert.ok(result);
  assert.ok(result.messages.some(({ ruleId }) => ruleId === '@typescript-eslint/no-unsafe-type-assertion'));
});

void test('CSS checks reject invalid names and property groups without rejecting local camelCase', async () => {
  const invalid = await stylelint.lint({
    code: '.Bad_name { color: var(--tone); display: block; }',
    config: styleConfig,
  });
  const rules = invalid.results.flatMap(({ warnings }) => warnings.map(({ rule }) => rule));
  assert.ok(rules.includes('selector-class-pattern'));
  assert.ok(rules.includes('order/properties-order'));
  const valid = await stylelint.lint({
    code: '.controlLabel { display: block; color: var(--tone); }',
    config: styleConfig,
  });
  assert.equal(valid.errored, false);
});

void test('component copy and Router property-order rules reject regression examples', async () => {
  const [component] = await eslint.lintText('export function Page() { return <h1>Hardcoded product copy</h1>; }', {
    filePath: 'src/components/pages/TemplateWelcome.tsx',
  });
  assert.ok(component);
  assert.ok(component.messages.some(({ ruleId }) => ruleId === 'react/jsx-no-literals'));
  const [route] = await eslint.lintText(
    'import { createFileRoute } from "@tanstack/react-router"; export const Route = createFileRoute("/")({ loader: () => "ready", beforeLoad: () => ({}) });',
    { filePath: 'src/routes/index.tsx' },
  );
  assert.ok(route);
  assert.ok(
    route.messages.some(
      ({ ruleId, severity }) => ruleId === '@tanstack/router/create-route-property-order' && severity === 2,
    ),
  );
});
