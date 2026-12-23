import { defineConfig } from '@wesley/quality/eslint';
import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';

const root = path.resolve(import.meta.dirname, '../..');
const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: defineConfig({ tsconfigRootDir: root }) });
const component = 'src/components/atoms/Button/Button.tsx';
const restrictions = new Set(['no-restricted-imports', 'no-restricted-syntax']);

async function restricted(code: string, filePath = component) {
  const [result] = await eslint.lintText(code, { filePath });
  assert.ok(result);

  return result.messages.filter(({ ruleId }) => restrictions.has(ruleId ?? ''));
}

async function assertBlocked(code: string, filePath = component) {
  const messages = await restricted(code, filePath);
  assert.equal(messages.length, 1, `${code}\n${JSON.stringify(messages)}`);
}

void test('reusable UI rejects server-only modules in every literal import form', async () => {
  for (const code of [
    'import { getUser } from "./user.server";',
    'import { getUser } from "../../content/user.server.ts";',
    'import type { Session } from "../../auth/session.server";',
    'import { getRequest } from "@tanstack/react-start/server";',
    'export { getUser } from "./user.server";',
    'export * from "../server/session";',
    'import user = require("./user.server");',
    'export const load = () => import("./user.server");',
    'export const load = () => import(`./user.server`);',
    'export const user: unknown = require("./user.server");',
    'export type User = typeof import("./user.server");',
  ]) {
    await assertBlocked(code);
  }
});

void test('reusable UI rejects database and persistence path segments', async () => {
  for (const code of [
    'import { users } from "../../db/schema";',
    'import { users } from "~/database";',
    'export const load = () => import("../persistence/orders");',
    'export type Order = import("../../db/types").Order;',
  ]) {
    await assertBlocked(code, 'src/components/molecules/Dialog/Dialog.tsx');
  }
});

void test('reusable UI keeps composition, content binding and lookalike names', async () => {
  for (const code of [
    'import { Button } from "../../atoms/Button/Button";',
    'import { welcomeCopy } from "../../content/welcome";',
    'import { Field } from "@base-ui/react/field";',
    'import { ServerStatus } from "./ServerStatus";',
    'import { observer } from "./observer";',
    'import { dbIcon } from "./dbIcon";',
    'import { serverless } from "./serverless";',
    'export const load = (name: string) => import(`./${name}.server`);',
  ]) {
    assert.deepEqual(await restricted(code, 'src/components/pages/TemplateWelcome.tsx'), [], code);
  }
});

void test('the boundary composes with fixture and native-private restrictions', async () => {
  const [fixture] = await restricted('import { user } from "./users.fixtures";');
  assert.equal(fixture?.ruleId, 'no-restricted-imports');
  assert.match(fixture.message, /fixtures/);
  const [member] = await restricted('export class Store { private value = 1; }');
  assert.equal(member?.ruleId, 'no-restricted-syntax');
  assert.match(member.message, /#private/);
});

void test('the boundary applies to reusable UI only, not tests, stories or application code', async () => {
  const server = 'import { renderToStaticMarkup } from "react-dom/server";';
  assert.deepEqual(await restricted(server, 'src/components/pages/ErrorPage.test.tsx'), []);
  assert.deepEqual(await restricted(server, 'src/components/atoms/Button/Button.stories.tsx'), []);
  assert.deepEqual(await restricted('import { user } from "./user.server";', 'src/auth/redirect.ts'), []);
});
