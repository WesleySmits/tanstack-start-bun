import { defineConfig } from '@wesley/quality/eslint';
import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '../..');
const shared = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: defineConfig({ tsconfigRootDir: root }),
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function projectFiles(configPath: string): Set<string> {
  const host: ts.ParseConfigFileHost = {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(diagnostic) {
      throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    },
  };

  return new Set(ts.getParsedCommandLineOfConfigFile(configPath, {}, host)?.fileNames);
}

const projects = new Map<string, Set<string>>();

function inNearestProject(file: string): boolean {
  const absolute = path.join(root, file);
  const tsconfig = ts.findConfigFile(path.dirname(absolute), (name) => ts.sys.fileExists(name));
  if (!tsconfig) {
    return false;
  }

  const included = projects.get(tsconfig) ?? projectFiles(tsconfig);
  projects.set(tsconfig, included);

  return included.has(absolute);
}

void test('every file with type-aware rules belongs to its nearest tsconfig', async () => {
  const tracked = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '*.ts', '*.tsx', '*.mts', '*.cts', '*.jsx'],
    { cwd: root, encoding: 'utf8' },
  );
  const files = tracked.split('\0').filter((file) => file && ts.sys.fileExists(path.join(root, file)));

  const outside: string[] = [];
  for (const file of files) {
    const resolved: unknown = await shared.calculateConfigForFile(path.join(root, file));
    const languageOptions = isRecord(resolved) && isRecord(resolved.languageOptions) ? resolved.languageOptions : null;
    const parserOptions =
      languageOptions && isRecord(languageOptions.parserOptions) ? languageOptions.parserOptions : null;
    if (parserOptions?.projectService === true && !inNearestProject(file)) {
      outside.push(file);
    }
  }

  assert.deepEqual(outside, ['oxlint.config.ts']);
  assert.ok(projectFiles(path.join(root, 'tests/quality/tsconfig.json')).has(path.join(root, 'oxlint.config.ts')));
});
