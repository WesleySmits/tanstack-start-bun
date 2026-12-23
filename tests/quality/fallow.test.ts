import base from '@wesley/quality/fallow' with { type: 'json' };
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const binary = path.join(repoRoot, 'node_modules/.bin/fallow');

interface TemplateFallowConfig {
  extends?: string[];
  duplicates?: { threshold?: number };
}

function parseDuplicates(value: unknown): { threshold: number } | undefined {
  if (value && typeof value === 'object' && 'threshold' in value && typeof value.threshold === 'number') {
    return { threshold: value.threshold };
  }

  return undefined;
}

function parseConsumerConfig(value: unknown): TemplateFallowConfig {
  assert.ok(value && typeof value === 'object');
  const extendsList =
    'extends' in value && Array.isArray(value.extends)
      ? value.extends.filter((item): item is string => typeof item === 'string')
      : undefined;
  const duplicates = 'duplicates' in value ? parseDuplicates(value.duplicates) : undefined;

  return {
    ...(extendsList ? { extends: extendsList } : {}),
    ...(duplicates ? { duplicates } : {}),
  };
}

const consumerConfig = parseConsumerConfig(JSON.parse(readFileSync(path.join(repoRoot, '.fallowrc.json'), 'utf8')));

void test('template .fallowrc.json extends @wesley/quality/fallow and sets a duplication threshold', () => {
  assert.ok(consumerConfig.extends?.includes('./node_modules/@wesley/quality/fallow.json'));
  assert.equal(typeof consumerConfig.duplicates?.threshold, 'number');
});

function fixture(files: Record<string, string>, configuration: object, run: (root: string) => void) {
  const root = mkdtempSync(path.join(tmpdir(), 'template-quality-gate-'));
  try {
    writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'quality-fixture', private: true }));
    writeFileSync(
      path.join(root, '.fallowrc.json'),
      JSON.stringify({
        ...base,
        duplicates: { ...base.duplicates, ...consumerConfig.duplicates },
        ...configuration,
      }),
    );
    for (const [name, contents] of Object.entries(files)) {
      const file = path.join(root, name);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, contents);
    }

    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

void test('Atomic Design import violations make the gate fail', () => {
  fixture(
    {
      'src/start.ts': 'import { atom } from "./components/atoms/Bad"; console.log(atom);',
      'src/components/atoms/Bad.ts': 'import { value } from "../molecules/Panel"; export const atom = value;',
      'src/components/molecules/Panel.ts': 'export const value = "panel";',
    },
    { entry: ['src/start.ts'] },
    (root) => {
      const result = spawnSync(binary, ['--root', root, '--quiet', '--fail-on-issues'], { encoding: 'utf8' });
      assert.equal(result.status, 1, result.stderr + result.stdout);
      assert.match(result.stdout, /Boundary|boundary/);
    },
  );
});

void test('reusable UI cannot dynamically import a product feature zone', () => {
  const zones = [...base.boundaries.zones, { name: 'features', patterns: ['src/features/**'] }];
  fixture(
    {
      'src/start.ts': 'import { load } from "./components/pages/Checkout"; console.log(load);',
      'src/components/pages/Checkout.ts': 'export const load = () => import("../../features/checkout/Checkout");',
      'src/features/checkout/Checkout.ts': 'export default "checkout";',
    },
    { entry: ['src/start.ts'], boundaries: { ...base.boundaries, zones } },
    (root) => {
      const result = spawnSync(binary, ['--root', root, '--quiet', '--fail-on-issues'], { encoding: 'utf8' });
      assert.equal(result.status, 1, result.stderr + result.stdout);
      assert.match(result.stdout, /pages → features/);
    },
  );
});

void test('the duplication budget is enforced by the required CLI flag', () => {
  const body = [
    'const total = input.price * input.count;',
    'const tax = total * input.tax;',
    'const discount = total * input.discount;',
    'const result = total + tax - discount;',
    'return { total, tax, discount, result };',
  ].join('\n');
  fixture(
    {
      'src/first.ts': `export function first(input) { ${body} }`,
      'src/second.ts': `export function second(input) { ${body} }`,
    },
    { entry: ['src/*.ts'], boundaries: { ...base.boundaries, coverage: { requireAllFiles: false } } },
    (root) => {
      const result = spawnSync(binary, ['--root', root, '--quiet', '--fail-on-issues'], {
        encoding: 'utf8',
      });
      assert.equal(result.status, 1, result.stderr + result.stdout);
      assert.match(result.stdout + result.stderr, /exceeds threshold/i);
    },
  );
});
